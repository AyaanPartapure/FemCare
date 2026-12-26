/**
 * FemCare Band Manager — Central Wearable Orchestrator & State Machine Engine
 * Single Source of Truth for Band Connection Lifecycle, Web Bluetooth GATT, Auto-Reconnect,
 * Stale Signal Detection, Periodic Persistence, and Application-Wide UI Synchronization.
 */

window.FemCareBandStates = {
    IDLE: 'idle',
    CHECKING: 'checking',
    PAIRING: 'pairing',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    STREAMING: 'streaming',
    DISCONNECTED: 'disconnected',
    RECONNECTING: 'reconnecting',
    UNAVAILABLE: 'unavailable',
    ERROR: 'error'
};

// Helper: Normalize state strings for backward compatibility
function normalizeState(stateStr) {
    if (!stateStr) return 'idle';
    const s = String(stateStr).toLowerCase();
    if (s === 'unpaired') return 'idle';
    if (s === 'device_unavailable') return 'unavailable';
    return s;
}

// ============================================================================
// 1. ADAPTER INTERFACES: REAL BLUETOOTH LOW ENERGY (WEB BLE) & SIMULATOR
// ============================================================================

class BaseBandAdapter {
    constructor(manager) {
        this.manager = manager;
    }
    async isAvailable() { return false; }
    async pair() { throw new Error('Not implemented'); }
    async reconnect(savedDeviceId) { throw new Error('Not implemented'); }
    async disconnect() { throw new Error('Not implemented'); }
    destroy() {}
}

class RealBluetoothBandAdapter extends BaseBandAdapter {
    constructor(manager) {
        super(manager);
        this.device = null;
        this.server = null;
        this.characteristics = new Map();
        this.onDisconnectedBound = this.onGattDisconnected.bind(this);
    }

    async isAvailable() {
        return !!(navigator && navigator.bluetooth && typeof navigator.bluetooth.requestDevice === 'function');
    }

    async pair() {
        if (!await this.isAvailable()) {
            const err = new Error('Web Bluetooth is not supported in this browser. Please use Chrome, Edge, or enable the Developer Simulator.');
            err.code = 'UNSUPPORTED';
            throw err;
        }

        const cfg = window.FemCareBandConfig || {
            DEVICE_NAME_PREFIXES: ['FemCare Band', 'FemCare', 'FB-100', 'FB-200', 'FemCareBand'],
            SERVICES: {
                HEART_RATE: '0000180d-0000-1000-8000-00805f9b34fb',
                BATTERY: '0000180f-0000-1000-8000-00805f9b34fb',
                DEVICE_INFO: '0000180a-0000-1000-8000-00805f9b34fb',
                ENV_SENSING: '0000181a-0000-1000-8000-00805f9b34fb',
                FEMCARE_TELEMETRY: '0000fc00-0000-1000-8000-00805f9b34fb'
            }
        };

        const filters = cfg.DEVICE_NAME_PREFIXES.map(prefix => ({ namePrefix: prefix }));

        try {
            // Request BLE Device via Browser Native Picker
            this.device = await navigator.bluetooth.requestDevice({
                filters: filters,
                optionalServices: [
                    cfg.SERVICES.HEART_RATE,
                    cfg.SERVICES.BATTERY,
                    cfg.SERVICES.ENV_SENSING,
                    cfg.SERVICES.FEMCARE_TELEMETRY,
                    cfg.SERVICES.DEVICE_INFO
                ]
            });
        } catch (domErr) {
            // User cancelled or no device in range
            if (domErr.name === 'NotFoundError' || domErr.message?.includes('cancelled') || domErr.message?.includes('canceled') || domErr.message?.includes('User cancelled')) {
                const cancelErr = new Error('Pairing cancelled by user.');
                cancelErr.code = 'USER_CANCELLED';
                throw cancelErr;
            }
            throw domErr;
        }

        if (!this.device) {
            const noDevErr = new Error('No compatible FemCare Band found.');
            noDevErr.code = 'NOT_FOUND';
            throw noDevErr;
        }

        this.device.addEventListener('gattserverdisconnected', this.onDisconnectedBound);
        await this.connectAndSubscribe();

        return {
            id: this.device.id,
            name: this.device.name || 'FemCare Band Pro'
        };
    }

    async reconnect(savedDeviceId) {
        if (!await this.isAvailable()) return false;

        if (navigator.bluetooth.getDevices) {
            try {
                const devices = await navigator.bluetooth.getDevices();
                const target = devices.find(d => d.id === savedDeviceId) || devices[0];
                if (target) {
                    this.device = target;
                    this.device.addEventListener('gattserverdisconnected', this.onDisconnectedBound);
                    await this.connectAndSubscribe();
                    return true;
                }
            } catch (e) {
                console.warn('[RealBLE] getDevices error:', e);
            }
        }
        return false;
    }

    async connectAndSubscribe() {
        if (!this.device || !this.device.gatt) throw new Error('No GATT server available on device');

        this.server = await this.device.gatt.connect();

        const cfg = window.FemCareBandConfig;

        // 1. Discover Heart Rate Service & Subscribe
        try {
            const hrService = await this.server.getPrimaryService(cfg.SERVICES.HEART_RATE);
            const hrChar = await hrService.getCharacteristic(cfg.CHARACTERISTICS.HEART_RATE_MEASUREMENT);
            await hrChar.startNotifications();
            hrChar.addEventListener('characteristicvaluechanged', (e) => {
                const sample = window.FemCareBandParser ? window.FemCareBandParser.parseHeartRateMeasurement(e.target.value) : null;
                if (sample) this.manager.onSensorSampleReceived(sample, 'HEART_RATE');
            });
            this.characteristics.set('hr', hrChar);
        } catch (e) {
            console.info('[RealBLE] Heart Rate service note:', e.message);
        }

        // 2. Discover Battery Service
        try {
            const batService = await this.server.getPrimaryService(cfg.SERVICES.BATTERY);
            const batChar = await batService.getCharacteristic(cfg.CHARACTERISTICS.BATTERY_LEVEL);
            const batVal = await batChar.readValue();
            const batteryPct = window.FemCareBandParser ? window.FemCareBandParser.parseBatteryLevel(batVal) : null;
            if (batteryPct !== null) this.manager.setBatteryLevel(batteryPct);

            await batChar.startNotifications();
            batChar.addEventListener('characteristicvaluechanged', (e) => {
                const b = window.FemCareBandParser ? window.FemCareBandParser.parseBatteryLevel(e.target.value) : null;
                if (b !== null) this.manager.setBatteryLevel(b);
            });
        } catch (e) {
            console.info('[RealBLE] Battery service note:', e.message);
        }

        // 3. Discover Master Protocol V2 Telemetry Service (0xFC00)
        try {
            const telService = await this.server.getPrimaryService(cfg.SERVICES.FEMCARE_PRIMARY);
            
            // Subscribe to 20-Byte Compact Telemetry Summary Characteristic (0xFC02)
            try {
                const summaryChar = await telService.getCharacteristic(cfg.CHARACTERISTICS.TELEMETRY_SUMMARY);
                await summaryChar.startNotifications();
                summaryChar.addEventListener('characteristicvaluechanged', (e) => {
                    const sample = window.FemCareBandParser ? window.FemCareBandParser.parseProtocolV2SummaryFrame(e.target.value) : null;
                    if (sample) {
                        this.manager.onSensorSampleReceived(sample, 'TELEMETRY_V2');
                    }
                });
                this.characteristics.set('telemetry_v2', summaryChar);
                console.info('[RealBLE] Subscribed to Protocol V2 20-byte Telemetry Stream (0xFC02)');
            } catch (sumErr) {
                console.warn('[RealBLE] Telemetry summary characteristic note:', sumErr.message);
            }

            // Perform Time Sync (0xFC05) - Write current UTC Epoch Seconds
            try {
                const timeChar = await telService.getCharacteristic(cfg.CHARACTERISTICS.TIME_SYNC);
                const epochSec = Math.floor(Date.now() / 1000);
                const timeBuffer = new ArrayBuffer(4);
                new DataView(timeBuffer).setUint32(0, epochSec, /* littleEndian */ true);
                await timeChar.writeValue(timeBuffer);
                console.info('[RealBLE] Time synchronization complete (UTC Epoch:', epochSec, ')');
            } catch (timeErr) {
                console.warn('[RealBLE] Time sync write note:', timeErr.message);
            }

            // Read Device Info (0xFC01)
            try {
                const infoChar = await telService.getCharacteristic(cfg.CHARACTERISTICS.DEVICE_INFO);
                const infoVal = await infoChar.readValue();
                const infoStr = new TextDecoder().decode(infoVal);
                console.info('[RealBLE] Device Info received:', infoStr);
            } catch (infoErr) {
                console.info('[RealBLE] Device Info read note:', infoErr.message);
            }

        } catch (e) {
            console.info('[RealBLE] Protocol V2 primary service discovery note:', e.message);
        }

    }

    onGattDisconnected() {
        console.warn('[RealBLE] Device GATT server disconnected');
        this.manager.onConnectionLost();
    }

    async disconnect() {
        if (this.device && this.device.gatt && this.device.gatt.connected) {
            try {
                this.device.gatt.disconnect();
            } catch (e) {}
        }
        if (this.device) {
            this.device.removeEventListener('gattserverdisconnected', this.onDisconnectedBound);
        }
        this.device = null;
        this.server = null;
        this.characteristics.clear();
    }

    destroy() {
        this.disconnect();
    }
}

class SimulatorBandAdapter extends BaseBandAdapter {
    constructor(manager) {
        super(manager);
        this.timer = null;
        this.currentMetrics = {
            hr: 72,
            spo2: 98.5,
            hrv: 68,
            gsr: 2.4,
            temp: 36.65,
            motion: 'Resting'
        };
    }

    async isAvailable() { return true; }

    async pair() {
        await new Promise(r => setTimeout(r, 600));
        this.startSimulationStream();
        return {
            id: 'SIM-FEMCARE-BAND-01',
            name: 'FemCare Band (Developer Simulator)'
        };
    }

    async reconnect() {
        await new Promise(r => setTimeout(r, 400));
        this.startSimulationStream();
        return true;
    }

    startSimulationStream() {
        if (this.timer) clearInterval(this.timer);

        this.timer = setInterval(() => {
            const s = this.manager.state;
            if (s === 'disconnected' || s === 'idle' || s === 'unavailable') {
                this.disconnect();
                return;
            }

            // Subtle physiological random walk
            const dHr = Math.floor(Math.random() * 3) - 1;
            this.currentMetrics.hr = Math.max(60, Math.min(96, this.currentMetrics.hr + dHr));

            const dGsr = (Math.random() * 0.16) - 0.08;
            this.currentMetrics.gsr = Number(Math.max(1.2, Math.min(5.8, this.currentMetrics.gsr + dGsr)).toFixed(2));

            const dHrv = Math.floor(Math.random() * 3) - 1;
            this.currentMetrics.hrv = Math.max(48, Math.min(84, this.currentMetrics.hrv + dHrv));

            const dTemp = (Math.random() * 0.02) - 0.01;
            this.currentMetrics.temp = Number(Math.max(36.3, Math.min(37.1, this.currentMetrics.temp + dTemp)).toFixed(2));

            const mStates = ['Resting', 'Resting', 'Light Movement', 'Moderate Activity'];
            if (Math.random() > 0.96) {
                this.currentMetrics.motion = mStates[Math.floor(Math.random() * mStates.length)];
            }

            const validated = window.FemCareBandParser ? window.FemCareBandParser.validateSample({
                ...this.currentMetrics,
                timestamp: new Date().toISOString()
            }) : { ...this.currentMetrics, timestamp: new Date().toISOString() };

            if (validated) {
                this.manager.onSensorSampleReceived(validated, 'SIMULATOR');
            }
        }, 2000);
    }

    async disconnect() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    destroy() {
        this.disconnect();
    }
}

// ============================================================================
// 2. CENTRAL FEMCARE BAND MANAGER (SINGLETON)
// ============================================================================

window.FemCareBandManager = {
    state: 'idle',
    adapterMode: 'BLE', // 'BLE' or 'SIMULATOR'
    adapter: null,
    pairedDevice: null,
    batteryLevel: null,
    signalQuality: 'Unknown',
    lastSampleTime: null,
    lastSavedTime: null,
    reconnectAttempts: 0,
    reconnectTimer: null,
    autoPersistTimer: null,
    staleCheckTimer: null,
    isPersisting: false,
    disconnectReason: null, // 'USER' or 'SIGNAL_LOSS'
    registeredDevices: [],

    init: async function() {
        const cfg = window.FemCareBandConfig || {
            STORAGE_KEYS: {
                IS_PAIRED: 'femcare_band_is_paired',
                PAIRED_DEVICE_NAME: 'femcare_band_paired_name',
                PAIRED_DEVICE_ID: 'femcare_band_paired_id',
                ADAPTER_MODE: 'femcare_band_adapter_mode'
            },
            SAMPLING: { STALE_SIGNAL_THRESHOLD_MS: 8000, PERSIST_INTERVAL_MS: 20000 },
            RECONNECT: { DELAYS_MS: [1000, 2000, 5000, 10000], MAX_RETRIES: 4 }
        };

        const isPaired = localStorage.getItem(cfg.STORAGE_KEYS.IS_PAIRED) === 'true';
        const savedName = localStorage.getItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_NAME);
        const savedId = localStorage.getItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_ID);
        const savedMode = localStorage.getItem(cfg.STORAGE_KEYS.ADAPTER_MODE) || 'BLE';

        this.adapterMode = savedMode;
        this.setupAdapter();

        // Stale Signal Watchdog
        if (this.staleCheckTimer) clearInterval(this.staleCheckTimer);
        this.staleCheckTimer = setInterval(() => this.checkSignalFreshness(), 3000);

        // Fetch authoritative database device records for authenticated user
        await this.loadUserDevices();

        // Returning User Reconnect vs First-Time Idle
        if (this.registeredDevices.length > 0) {
            const primary = this.registeredDevices[0];
            this.pairedDevice = {
                id: primary.device_uid || savedId || 'FEMI-BAND-ESP32',
                dbId: primary.id,
                name: primary.device_name || savedName || 'FemiCare Band',
                battery: primary.battery,
                firmware: primary.firmware_version,
                hardware: primary.hardware_revision,
                last_seen: primary.last_seen_at,
                last_sync: primary.last_sync,
                pairing_status: primary.pairing_status,
                connection_status: primary.connection_status
            };
            if (primary.battery !== null && primary.battery !== undefined) {
                this.batteryLevel = primary.battery;
            }

            if (isPaired) {
                this.setState('checking', { message: 'Checking Band…' });
                await this.attemptAutoReconnect();
            } else {
                this.setState('disconnected');
            }
        } else if (isPaired && savedId) {
            this.pairedDevice = { id: savedId, name: savedName || 'FemiCare Band' };
            this.setState('checking', { message: 'Checking Band…' });
            await this.attemptAutoReconnect();
        } else {
            this.setState('idle');
        }
    },

    loadUserDevices: async function() {
        if (!window.ApiClient) return [];
        try {
            const res = await window.ApiClient.get('/devices');
            if (res && res.success) {
                this.registeredDevices = res.devices || [];
                if (this.registeredDevices.length > 0) {
                    const primary = this.registeredDevices[0];
                    this.pairedDevice = {
                        id: primary.device_uid,
                        dbId: primary.id,
                        name: primary.device_name,
                        battery: primary.battery,
                        firmware: primary.firmware_version,
                        hardware: primary.hardware_revision,
                        last_seen: primary.last_seen_at,
                        last_sync: primary.last_sync,
                        pairing_status: primary.pairing_status,
                        connection_status: primary.connection_status
                    };
                    if (primary.battery !== null && primary.battery !== undefined) {
                        this.batteryLevel = primary.battery;
                    }
                }
                return this.registeredDevices;
            }
        } catch (err) {
            console.warn('[BandManager] Failed to load devices from backend:', err);
        }
        return [];
    },

    setupAdapter: function() {
        if (this.adapter) this.adapter.destroy();

        if (this.adapterMode === 'BLE') {
            this.adapter = new RealBluetoothBandAdapter(this);
        } else {
            this.adapter = new SimulatorBandAdapter(this);
        }
    },

    setState: function(newState, details = {}) {
        const norm = normalizeState(newState);
        const oldState = this.state;
        this.state = norm;
        console.log(`[BandManager] State transition: ${oldState} -> ${norm}`);

        const isStreaming = (norm === 'streaming');
        const isConnected = (norm === 'connected' || isStreaming);

        // Sync DataEngine mode
        if (window.DataEngine) {
            window.DataEngine.state.deviceStatus = isConnected ? 'CONNECTED' : 'DISCONNECTED';
            window.DataEngine.state.battery = this.batteryLevel;
            window.DataEngine.state.signalQuality = this.signalQuality;
            window.DataEngine.updateDataMode();
        }

        // Broadcast global state changed event
        document.dispatchEvent(new CustomEvent('femcare:bandStateChanged', {
            detail: {
                state: this.state,
                previousState: oldState,
                device: this.pairedDevice,
                battery: this.batteryLevel,
                signal: this.signalQuality,
                adapterMode: this.adapterMode,
                disconnectReason: this.disconnectReason,
                ...details
            }
        }));

        this.updateGlobalPillUI();
        this.updateConnectionCenterUI();
        this.updateDevicePageUI();
    },

    // ── PAIRING FLOW ──────────────────────────────────────────────────────────
    pairBand: async function() {
        try {
            this.disconnectReason = null;
            this.setState('pairing');
            this.setupAdapter();

            this.setState('connecting');
            const dev = await this.adapter.pair();

            this.pairedDevice = dev;
            const cfg = window.FemCareBandConfig;
            if (cfg) {
                localStorage.setItem(cfg.STORAGE_KEYS.IS_PAIRED, 'true');
                localStorage.setItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_ID, dev.id);
                localStorage.setItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_NAME, dev.name);
                localStorage.setItem(cfg.STORAGE_KEYS.ADAPTER_MODE, this.adapterMode);
            }

            this.reconnectAttempts = 0;
            this.setState('connected');
            this.startAutoPersistence();

            // Register device in backend database with ownership binding
            if (window.ApiClient) {
                await window.ApiClient.post('/devices/register', {
                    device_uuid: dev.id,
                    device_name: dev.name,
                    hardware_version: 'REV_A_ESP32',
                    firmware_version: 'v2.0.0-ble'
                }).catch(() => null);
                await this.loadUserDevices();
            }

            this.renderDevicePage();
            if (window.UI) window.UI.showToast(`Paired & connected to ${dev.name}.`, 'success');
        } catch (err) {
            console.warn('[BandManager] Pairing note:', err);

            if (err.code === 'USER_CANCELLED') {
                this.setState(this.pairedDevice ? 'disconnected' : 'idle');
                if (window.UI) window.UI.showToast('Pairing cancelled.', 'info');
                this.renderDevicePage();
                return;
            }

            if (err.code === 'NOT_FOUND' || err.name === 'NotFoundError') {
                this.setState('unavailable', { error: 'No compatible device found nearby.' });
                if (window.UI) window.UI.showToast('No compatible FemCare Band found nearby.', 'error');
                this.renderDevicePage();
                return;
            }

            if (err.code === 'UNSUPPORTED') {
                this.setState('unavailable', { error: err.message });
                if (window.UI) window.UI.showToast(err.message, 'error');
                this.renderDevicePage();
                return;
            }

            this.setState('error', { error: err.message });
            if (window.UI) window.UI.showToast(err.message || 'Bluetooth connection failed.', 'error');
            this.renderDevicePage();
        }
    },

    attemptAutoReconnect: async function() {
        if (!this.pairedDevice) {
            this.setState('idle');
            return;
        }

        if (this.disconnectReason === 'USER') {
            this.setState('disconnected');
            return;
        }

        this.setState('reconnecting', { attempt: this.reconnectAttempts + 1 });

        try {
            const success = await this.adapter.reconnect(this.pairedDevice.id);
            if (success) {
                this.reconnectAttempts = 0;
                this.disconnectReason = null;
                this.setState('connected');
                this.startAutoPersistence();

                if (window.ApiClient) {
                    await window.ApiClient.post('/device/connect').catch(() => null);
                }

                if (window.UI) window.UI.showToast('FemCare Band reconnected.', 'success');
            } else {
                this.scheduleReconnectBackoff();
            }
        } catch (e) {
            console.warn('[BandManager] Reconnect attempt failed:', e);
            this.scheduleReconnectBackoff();
        }
    },

    scheduleReconnectBackoff: function() {
        const cfg = window.FemCareBandConfig || { RECONNECT: { DELAYS_MS: [1000, 2000, 5000, 10000], MAX_RETRIES: 4 } };
        const delays = cfg.RECONNECT.DELAYS_MS;
        const delay = delays[Math.min(this.reconnectAttempts, delays.length - 1)];
        this.reconnectAttempts++;

        if (this.reconnectAttempts > cfg.RECONNECT.MAX_RETRIES) {
            console.log('[BandManager] Max reconnect attempts reached. Transitioning to disconnected.');
            this.setState('disconnected');
            return;
        }

        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
            this.attemptAutoReconnect();
        }, delay);
    },

    onConnectionLost: function() {
        if (this.state === 'idle' || this.state === 'disconnected') return;
        this.disconnectReason = 'SIGNAL_LOSS';
        this.stopAutoPersistence();
        this.attemptAutoReconnect();
    },

    // ── DISCONNECT & FORGET ───────────────────────────────────────────────────
    confirmDisconnect: function() {
        const modalId = 'disconnect-confirm-modal';
        let modal = document.getElementById(modalId);
        if (!modal) {
            modal = document.createElement('div');
            modal.id = modalId;
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content card-panel" style="max-width: 420px; margin: 12% auto; border-radius: 24px; padding: 28px; background: var(--bg-card); box-shadow: 0 20px 60px rgba(34, 48, 66, 0.18);">
                    <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
                        <div style="width:42px; height:42px; border-radius:12px; background:rgba(239, 68, 68, 0.1); color:#EF4444; display:flex; align-items:center; justify-content:center; font-size:20px;">
                            🔌
                        </div>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0;">Disconnect FemCare Band?</h3>
                    </div>
                    <p class="text-sm text-secondary mb-4" style="line-height: 1.6;">
                        Live monitoring will stop. Your device remains paired and all previously saved health history remains fully available in your account.
                    </p>
                    <div style="display:flex; gap:10px; justify-content:flex-end;">
                        <button class="btn btn-secondary" onclick="window.UI.closeModal('${modalId}')">Cancel</button>
                        <button class="btn btn-primary" style="background:#EF4444; border-color:#EF4444; color:#fff;" onclick="window.FemCareBandManager.executeDisconnect(); window.UI.closeModal('${modalId}');">
                            Disconnect Band
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
        if (window.UI) window.UI.openModal(modalId);
    },

    executeDisconnect: async function() {
        this.disconnectReason = 'USER';
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.stopAutoPersistence();
        if (this.adapter) await this.adapter.disconnect().catch(() => null);

        if (window.ApiClient) {
            await window.ApiClient.post('/device/disconnect').catch(() => null);
        }

        this.setState('disconnected');
        this.renderDevicePage();
        if (window.UI) window.UI.showToast('FemCare Band disconnected.', 'info');
    },

    disconnectBand: function() {
        this.confirmDisconnect();
    },

    forgetBand: async function() {
        if (this.registeredDevices.length > 0) {
            const primary = this.registeredDevices[0];
            this.openUnpairModal(primary.id, primary.device_name);
        } else {
            this.executeForgetLocal();
        }
    },

    executeForgetLocal: async function() {
        this.disconnectReason = 'USER';
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.stopAutoPersistence();
        if (this.adapter) await this.adapter.disconnect().catch(() => null);

        this.pairedDevice = null;
        this.registeredDevices = [];
        const cfg = window.FemCareBandConfig;
        if (cfg) {
            localStorage.removeItem(cfg.STORAGE_KEYS.IS_PAIRED);
            localStorage.removeItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_ID);
            localStorage.removeItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_NAME);
        }

        if (window.ApiClient) {
            await window.ApiClient.post('/device/disconnect').catch(() => null);
        }

        this.setState('idle');
        this.renderDevicePage();
        if (window.UI) window.UI.showToast('FemCare Band uncoupled.', 'info');
    },

    renameDevice: async function(deviceId, newName) {
        if (!window.ApiClient || !deviceId) return;
        const name = String(newName || '').trim();
        if (!name) {
            if (window.UI) window.UI.showToast('Device name cannot be blank.', 'warning');
            return;
        }
        try {
            const res = await window.ApiClient.patch(`/devices/${deviceId}`, { device_name: name });
            if (res && res.success) {
                if (this.pairedDevice && (this.pairedDevice.dbId === deviceId || this.pairedDevice.id === deviceId)) {
                    this.pairedDevice.name = name;
                    const cfg = window.FemCareBandConfig;
                    if (cfg) localStorage.setItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_NAME, name);
                }
                await this.loadUserDevices();
                this.renderDevicePage();
                this.updateGlobalPillUI();
                this.updateConnectionCenterUI();
                if (window.UI) window.UI.showToast(`Band renamed to "${name}".`, 'success');
            }
        } catch (err) {
            console.warn('[BandManager] Rename failed:', err);
            if (window.UI) window.UI.showToast(err.message || 'Failed to rename band.', 'error');
        }
    },

    unpairDevice: async function(deviceId) {
        if (!window.ApiClient || !deviceId) return;
        try {
            this.disconnectReason = 'USER';
            if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
            this.stopAutoPersistence();
            if (this.adapter) await this.adapter.disconnect().catch(() => null);

            const res = await window.ApiClient.delete(`/devices/${deviceId}`);
            if (res && res.success) {
                this.pairedDevice = null;
                this.registeredDevices = [];
                const cfg = window.FemCareBandConfig;
                if (cfg) {
                    localStorage.removeItem(cfg.STORAGE_KEYS.IS_PAIRED);
                    localStorage.removeItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_ID);
                    localStorage.removeItem(cfg.STORAGE_KEYS.PAIRED_DEVICE_NAME);
                }
                await this.loadUserDevices();
                this.setState('idle');
                this.renderDevicePage();
                if (window.UI) window.UI.showToast('FemiCare Band removed. Historical records safely preserved.', 'info');
            }
        } catch (err) {
            console.warn('[BandManager] Unpair failed:', err);
            if (window.UI) window.UI.showToast(err.message || 'Failed to unpair band.', 'error');
        }
    },

    syncBatchToBackend: async function() {
        if (!window.ApiClient) return;
        const btn = document.getElementById('device-sync-btn');
        if (btn) { btn.disabled = true; btn.textContent = 'Syncing...'; }

        try {
            const isPhysical = (this.adapterMode === 'BLE');
            const deviceId = this.pairedDevice ? (this.pairedDevice.id || this.pairedDevice.device_uid) : (isPhysical ? 'BLE-FEMCARE-BAND-PRO' : 'SIM-FEMCARE-BAND-01');
            const currentUserId = window.AuthManager?.getCurrentUser()?.id || 0;

            // Fetch pending records from durable IndexedDB queue first
            let pendingItems = [];
            if (window.FemCareDurableQueue) {
                pendingItems = await window.FemCareDurableQueue.getPendingRecords(currentUserId, 50);
            }

            // Fallback to offlineBuffer if pendingItems is empty
            if ((!pendingItems || pendingItems.length === 0) && this.offlineBuffer && this.offlineBuffer.length > 0) {
                pendingItems = this.offlineBuffer.slice(0, 50);
            }

            if ((!pendingItems || pendingItems.length === 0) && window.DataEngine) {
                const live = window.DataEngine.getCurrentData();
                if (live && live.hr) {
                    const fallbackSample = {
                        sequence: ++this.lastSequence,
                        captured_at: live.timestamp || new Date().toISOString(),
                        heart_rate: (live.hr !== undefined && live.hr !== null) ? live.hr : null,
                        spo2: isPhysical ? ((live.spo2 !== undefined && live.spo2 !== null) ? live.spo2 : null) : (live.spo2 || 98.0),
                        hrv: isPhysical ? ((live.hrv !== undefined && live.hrv !== null) ? live.hrv : null) : (live.hrv || 65.0),
                        gsr: isPhysical ? ((live.gsr !== undefined && live.gsr !== null) ? live.gsr : null) : (live.gsr || 2.2),
                        temperature: isPhysical ? ((live.temp !== undefined && live.temp !== null) ? live.temp : (live.temperature !== undefined ? live.temperature : null)) : (live.temp || 36.6),
                        motion: live.motion || 'Resting',
                        steps: isPhysical ? ((live.steps !== undefined && live.steps !== null) ? live.steps : null) : (live.steps || 4820),
                        quality_status: 'good',
                        battery_percent: this.batteryLevel,
                        source: isPhysical ? 'physical_band' : 'developer_simulator'
                    };
                    if (window.FemCareDurableQueue) {
                        const enqueued = await window.FemCareDurableQueue.enqueue({ ...fallbackSample, deviceId });
                        if (enqueued) pendingItems = [enqueued];
                    } else {
                        pendingItems = [fallbackSample];
                    }
                }
            }

            if (!pendingItems || pendingItems.length === 0) {
                if (window.UI) window.UI.showToast('No new telemetry records to sync.', 'info');
                return;
            }

            const payload = {
                source: isPhysical ? 'physical_band' : 'developer_simulator',
                device_id: deviceId,
                session_id: this.sessionId || ('sess_' + Date.now().toString(36)),
                protocol_version: 2,
                samples: pendingItems
            };

            const res = await window.ApiClient.post('/wearable/batch', payload);
            if (res && res.success) {
                // Remove acknowledged records from IndexedDB
                const confirmedIds = pendingItems.map(p => p.id).filter(id => id !== undefined && id !== null);
                if (window.FemCareDurableQueue && confirmedIds.length > 0) {
                    await window.FemCareDurableQueue.removeConfirmedRecords(confirmedIds);
                }
                if (this.offlineBuffer && this.offlineBuffer.length > 0) {
                    this.offlineBuffer.splice(0, pendingItems.length);
                }

                this.lastSavedTime = new Date();
                await this.loadUserDevices();
                this.renderDevicePage();
                const storedCount = res.stored_records ?? res.accepted_records ?? pendingItems.length;
                const dupCount = res.duplicate_records ?? 0;
                const msg = `Sync complete: ${storedCount} records stored${dupCount > 0 ? `, ${dupCount} duplicates skipped` : ''}.`;
                if (window.UI) window.UI.showToast(msg, 'success');
            }
        } catch (err) {
            console.warn('[BandManager] Sync error:', err);
            // Mark failed attempts in IndexedDB
            const failedIds = (pendingItems || []).map(p => p.id).filter(id => id !== undefined && id !== null);
            if (window.FemCareDurableQueue && failedIds.length > 0) {
                window.FemCareDurableQueue.markFailedRecords(failedIds);
            }
            if (window.UI) window.UI.showToast(err.message || 'Telemetry sync failed. Records safely retained in offline queue.', 'error');
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = '🔄 Sync Telemetry'; }
        }
    },


    // ── TELEMETRY SAMPLING ────────────────────────────────────────────────────
    onSensorSampleReceived: function(sample, sourceChannel) {
        if (this.state !== 'streaming') {
            this.setState('streaming');
        }

        this.lastSampleTime = new Date();
        this.signalQuality = 'Good';

        if (!this.offlineBuffer) this.offlineBuffer = [];
        if (!this.sessionId) this.sessionId = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
        if (!this.lastSequence) this.lastSequence = 0;

        const isPhysical = (this.adapterMode === 'BLE');
        const hrVal = sample.metrics ? sample.metrics.heartRate : sample.hr;
        const spo2Val = sample.metrics ? sample.metrics.spo2 : sample.spo2;
        const hrvVal = sample.metrics ? sample.metrics.hrvRmssd : sample.hrv;
        const gsrVal = sample.metrics ? sample.metrics.eda : sample.gsr;
        const tempVal = sample.metrics ? sample.metrics.skinTemperature : sample.temp;
        const motionVal = sample.metrics ? sample.metrics.motion : (sample.motion || 'Resting');
        const seqVal = sample.sequence || (++this.lastSequence);
        const capturedAt = sample.capturedAt || sample.timestamp || new Date().toISOString();
        const qualityStatus = sample.quality ? (sample.quality.overall || 'good') : (isPhysical ? 'good' : 'unverified');

        if (sample.battery) {
            this.batteryLevel = sample.battery;
        }

        const deviceId = this.pairedDevice ? (this.pairedDevice.id || this.pairedDevice.device_uid) : (isPhysical ? 'BLE-FEMCARE-BAND-PRO' : 'SIM-FEMCARE-BAND-01');

        // Buffer for durable batch persistence
        const sampleRecord = {
            sequence: seqVal,
            captured_at: capturedAt,
            heart_rate: hrVal,
            spo2: spo2Val,
            hrv: hrvVal,
            gsr: gsrVal,
            temperature: tempVal,
            motion: motionVal,
            steps: isPhysical ? ((window.DataEngine?.state?.liveData?.steps !== undefined && window.DataEngine?.state?.liveData?.steps !== null) ? window.DataEngine.state.liveData.steps : null) : (window.DataEngine?.state?.liveData?.steps || 4820),
            quality_status: qualityStatus,
            battery_percent: this.batteryLevel,
            source: isPhysical ? 'physical_band' : 'developer_simulator',
            deviceId: deviceId
        };

        this.offlineBuffer.push(sampleRecord);
        if (this.offlineBuffer.length > 500) this.offlineBuffer.shift();

        // Enqueue asynchronously into durable IndexedDB queue
        if (window.FemCareDurableQueue) {
            window.FemCareDurableQueue.enqueue(sampleRecord).catch(e => console.warn('[BandManager] Durable enqueue note:', e));
        }

        if (window.DataEngine) {
            if (hrVal) window.DataEngine.state.liveData.hr = hrVal;
            if (spo2Val) window.DataEngine.state.liveData.spo2 = spo2Val;
            if (hrvVal) window.DataEngine.state.liveData.hrv = hrvVal;
            if (gsrVal) window.DataEngine.state.liveData.gsr = gsrVal;
            if (tempVal) window.DataEngine.state.liveData.temp = tempVal;
            if (motionVal) window.DataEngine.state.liveData.motion = motionVal;
            window.DataEngine.state.liveData.timestamp = capturedAt;

            if (hrVal) window.DataEngine.appendBuffer('hr', hrVal);
            if (spo2Val) window.DataEngine.appendBuffer('spo2', spo2Val);
            if (hrvVal) window.DataEngine.appendBuffer('hrv', hrvVal);
            if (gsrVal) window.DataEngine.appendBuffer('gsr', gsrVal);
            if (tempVal) window.DataEngine.appendBuffer('temp', tempVal);

            window.DataEngine.broadcastDataUpdate();
        }
    },

    setBatteryLevel: function(pct) {
        this.batteryLevel = Math.max(0, Math.min(100, pct));
    },

    startAutoPersistence: function() {
        if (this.autoPersistTimer) clearInterval(this.autoPersistTimer);
        const interval = (window.FemCareBandConfig && window.FemCareBandConfig.SAMPLING.PERSIST_INTERVAL_MS) || 10000;

        this.autoPersistTimer = setInterval(() => {
            this.persistSnapshotToBackend();
        }, interval);
    },

    stopAutoPersistence: function() {
        if (this.autoPersistTimer) {
            clearInterval(this.autoPersistTimer);
            this.autoPersistTimer = null;
        }
    },

    persistSnapshotToBackend: async function() {
        if (this.isPersisting || !window.ApiClient) return;

        this.isPersisting = true;
        try {
            const isPhysical = (this.adapterMode === 'BLE');
            const deviceId = this.pairedDevice ? (this.pairedDevice.device_uid || this.pairedDevice.id) : (isPhysical ? 'BLE-FEMCARE-BAND-PRO' : 'SIM-FEMCARE-BAND-01');
            const currentUserId = window.AuthManager?.getCurrentUser()?.id || 0;

            let pendingItems = [];
            if (window.FemCareDurableQueue) {
                pendingItems = await window.FemCareDurableQueue.getPendingRecords(currentUserId, 50);
            }

            if ((!pendingItems || pendingItems.length === 0) && this.offlineBuffer && this.offlineBuffer.length > 0) {
                pendingItems = this.offlineBuffer.slice(0, 50);
            }

            if (pendingItems && pendingItems.length > 0) {
                const payload = {
                    source: isPhysical ? 'physical_band' : 'developer_simulator',
                    device_id: deviceId,
                    session_id: this.sessionId || ('sess_' + Date.now().toString(36)),
                    protocol_version: 2,
                    samples: pendingItems
                };

                const res = await window.ApiClient.post('/wearable/batch', payload);
                if (res && res.success) {
                    const confirmedIds = pendingItems.map(p => p.id).filter(id => id !== undefined && id !== null);
                    if (window.FemCareDurableQueue && confirmedIds.length > 0) {
                        await window.FemCareDurableQueue.removeConfirmedRecords(confirmedIds);
                    }
                    if (this.offlineBuffer && this.offlineBuffer.length > 0) {
                        this.offlineBuffer.splice(0, pendingItems.length);
                    }
                    this.lastSavedTime = new Date();
                    console.debug(`[BandManager] Batch of ${pendingItems.length} durable sample(s) persisted.`);
                }
            }
        } catch (err) {
            console.warn('[BandManager] Auto-persist error:', err);
        } finally {
            this.isPersisting = false;
        }
    },



    checkSignalFreshness: function() {
        if (this.state === 'streaming' && this.lastSampleTime) {
            const elapsed = new Date() - this.lastSampleTime;
            const thresh = (window.FemCareBandConfig && window.FemCareBandConfig.SAMPLING.STALE_SIGNAL_THRESHOLD_MS) || 8000;
            if (elapsed > thresh) {
                this.signalQuality = 'Interrupted';
            } else {
                this.signalQuality = 'Good';
            }
        }
        this.updateGlobalPillUI();
    },

    getTimeSinceLastSampleText: function() {
        if (!this.lastSampleTime) return 'No live packets';
        const sec = Math.round((new Date() - this.lastSampleTime) / 1000);
        if (sec < 3) return 'Just now';
        if (sec < 60) return `${sec}s ago`;
        return `${Math.round(sec / 60)}m ago`;
    },

    switchAdapterMode: function(newMode) {
        if (newMode !== 'BLE' && newMode !== 'SIMULATOR') return;
        this.adapterMode = newMode;
        if (window.FemCareBandConfig) {
            localStorage.setItem(window.FemCareBandConfig.STORAGE_KEYS.ADAPTER_MODE, newMode);
        }
        this.setupAdapter();
        if (window.UI) window.UI.showToast(`Switched adapter to ${newMode === 'BLE' ? 'Real Web Bluetooth Low Energy' : 'Developer Simulator'}.`, 'info');
        if (this.pairedDevice && this.state !== 'disconnected') {
            this.attemptAutoReconnect();
        }
    },

    // ── 3. TOP-RIGHT GLOBAL BADGE UI SYNCHRONIZER ─────────────────────────────
    updateGlobalPillUI: function() {
        const pill = document.getElementById('global-device-pill');
        const dot = document.getElementById('global-device-dot');
        const txt = document.getElementById('global-device-text');
        if (!pill || !dot || !txt) return;

        pill.onclick = () => this.openBandStatusPanel();

        const s = this.state;
        if (s === 'idle' || s === 'disconnected') {
            dot.className = 'device-dot';
            txt.textContent = 'No Band Connected';
            pill.style.backgroundColor = 'var(--bg-card)';
            pill.style.borderColor = 'var(--border-color)';
            pill.style.color = 'var(--text-muted)';
        } else if (s === 'checking') {
            dot.className = 'device-dot';
            txt.textContent = 'Checking Band…';
            pill.style.backgroundColor = 'var(--blue-soft)';
            pill.style.borderColor = 'var(--blue-primary)';
            pill.style.color = 'var(--blue-deep)';
        } else if (s === 'pairing') {
            dot.className = 'device-dot';
            txt.textContent = 'Pairing...';
            pill.style.backgroundColor = 'var(--pink-soft)';
            pill.style.borderColor = 'var(--pink-primary)';
            pill.style.color = 'var(--pink-deep)';
        } else if (s === 'connecting') {
            dot.className = 'device-dot';
            txt.textContent = 'Connecting...';
            pill.style.backgroundColor = 'var(--blue-soft)';
            pill.style.borderColor = 'var(--blue-primary)';
            pill.style.color = 'var(--blue-deep)';
        } else if (s === 'connected') {
            dot.className = 'device-dot connected';
            txt.textContent = 'FemCare Band Connected';
            pill.style.backgroundColor = 'var(--blue-soft)';
            pill.style.borderColor = 'var(--blue-primary)';
            pill.style.color = 'var(--blue-deep)';
        } else if (s === 'streaming') {
            dot.className = 'device-dot connected';
            txt.innerHTML = `FemCare Band Live`;
            pill.style.backgroundColor = 'rgba(16, 185, 129, 0.12)';
            pill.style.borderColor = 'rgba(16, 185, 129, 0.35)';
            pill.style.color = '#059669';
        } else if (s === 'reconnecting') {
            dot.className = 'device-dot';
            txt.textContent = 'Reconnecting...';
            pill.style.backgroundColor = 'rgba(245, 158, 11, 0.12)';
            pill.style.borderColor = 'rgba(245, 158, 11, 0.35)';
            pill.style.color = '#D97706';
        } else if (s === 'unavailable') {
            dot.className = 'device-dot';
            txt.textContent = 'No Band Found';
            pill.style.backgroundColor = 'var(--bg-card)';
            pill.style.borderColor = 'var(--border-color)';
            pill.style.color = 'var(--text-muted)';
        } else if (s === 'error') {
            dot.className = 'device-dot';
            txt.textContent = 'Connection Issue';
            pill.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
            pill.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            pill.style.color = '#EF4444';
        }
    },

    // ── 4. LIVE HEALTH CONNECTION CENTER SECTION ──────────────────────────────
    updateConnectionCenterUI: function() {
        const center = document.getElementById('band-connection-center');
        if (!center) return;

        const s = this.state;
        const isStreaming = (s === 'streaming');
        const isConnected = (s === 'connected' || isStreaming);

        if (s === 'idle' || s === 'unavailable' || s === 'error') {
            const isUnav = (s === 'unavailable' || s === 'error');
            center.innerHTML = `
                <div class="card-panel" style="padding: 24px 28px; border-radius: 20px; background: linear-gradient(135deg, #FFFFFF 0%, #FFF5F8 100%); border: 1.5px dashed ${isUnav ? 'rgba(239,68,68,0.4)' : 'var(--pink-primary)'}; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 20px;">
                    <div style="display: flex; align-items: center; gap: 16px;">
                        <div class="band-pairing-pulse-ring" style="width: 50px; height: 50px; border-radius: 16px; background: ${isUnav ? 'rgba(239,68,68,0.1)' : 'var(--pink-soft)'}; color: ${isUnav ? '#EF4444' : 'var(--pink-deep)'}; display: flex; align-items: center; justify-content: center; font-size: 24px; position: relative;">
                            ${isUnav ? '⚠️' : '⌚'}
                            <span class="pulse-ring"></span>
                        </div>
                        <div>
                            <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin: 0 0 3px 0;">
                                ${isUnav ? 'No Compatible Device Found' : 'No FemCare Band Connected'}
                            </h3>
                            <p class="text-xs text-secondary" style="margin: 0; max-width: 480px;">
                                ${isUnav ? 'Make sure Bluetooth is enabled and the band is nearby, or switch to the Developer Simulator.' : 'Authorize your FemCare Band to begin live biological monitoring.'}
                            </p>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                        <select class="form-control" style="font-size: 12px; height: 36px; border-radius: 10px; padding: 4px 10px;" onchange="window.FemCareBandManager.switchAdapterMode(this.value)">
                            <option value="SIMULATOR" ${this.adapterMode === 'SIMULATOR' ? 'selected' : ''}>Developer Simulator</option>
                            <option value="BLE" ${this.adapterMode === 'BLE' ? 'selected' : ''}>Real Web Bluetooth (BLE)</option>
                        </select>
                        <button class="btn btn-primary" onclick="window.FemCareBandManager.pairBand()" style="padding: 8px 20px; font-weight: 700;">
                            <span>${isUnav ? 'Try Again' : 'Connect Band'}</span>
                        </button>
                    </div>
                </div>
            `;
        } else if (s === 'pairing' || s === 'connecting' || s === 'reconnecting' || s === 'checking') {
            const label = s === 'reconnecting' ? 'Reconnecting to FemCare Band…' : (s === 'checking' ? 'Checking Band Connection…' : (s === 'pairing' ? 'Pairing with FemCare Band…' : 'Connecting to FemCare Band…'));
            center.innerHTML = `
                <div class="card-panel" style="padding: 20px 24px; border-radius: 18px; background: linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%); border: 1px solid var(--blue-primary); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;">
                    <div style="display: flex; align-items: center; gap: 14px;">
                        <div style="width: 42px; height: 42px; border-radius: 12px; background: var(--blue-soft); color: var(--blue-deep); display: flex; align-items: center; justify-content: center;">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="animation: spin 1s linear infinite;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path></svg>
                        </div>
                        <div>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <strong style="font-size: 15px; color: var(--text-main);">${label}</strong>
                                <span class="tag-btn" style="background: rgba(245, 158, 11, 0.12); color: #D97706; font-size: 10px;">${s.toUpperCase()}</span>
                            </div>
                            <p class="text-xs text-secondary" style="margin: 2px 0 0 0;">Keep band nearby. Your saved history remains available.</p>
                        </div>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="window.FemCareBandManager.forgetBand()">Cancel</button>
                </div>
            `;
        } else if (s === 'disconnected') {
            center.innerHTML = `
                <div class="card-panel" style="padding: 16px 22px; border-radius: 16px; background: var(--bg-card); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 36px; height: 36px; border-radius: 10px; background: var(--bg-main); color: var(--text-muted); display: flex; align-items: center; justify-content: center; font-size: 16px;">
                            ⌚
                        </div>
                        <div>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <strong style="font-size: 14px; color: var(--text-main);">${this.pairedDevice ? this.pairedDevice.name : 'FemCare Band'}</strong>
                                <span class="tag-btn" style="font-size: 10px;">○ Band Disconnected</span>
                            </div>
                            <span class="text-xs text-muted">Live monitoring paused • Showing stored history</span>
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-primary btn-sm" onclick="window.FemCareBandManager.attemptAutoReconnect()">Reconnect</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.FemCareBandManager.openBandStatusPanel()">Manage Device</button>
                    </div>
                </div>
            `;
        } else {
            // Connected / Streaming
            const devName = this.pairedDevice ? this.pairedDevice.name : 'FemCare Band Pro';
            const adapterTag = this.adapterMode === 'BLE' ? 'FemCare Band (BLE)' : 'Developer Simulator';
            const sigText = this.getTimeSinceLastSampleText();

            center.innerHTML = `
                <div class="card-panel" style="padding: 14px 20px; border-radius: 16px; background: linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(5, 150, 105, 0.1); color: #059669; display: flex; align-items: center; justify-content: center; font-size: 18px;">
                            ⌚
                        </div>
                        <div>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <strong style="font-size: 14.5px; color: var(--text-main);">${devName}</strong>
                                <span class="tag-btn active" style="background: rgba(5, 150, 105, 0.12); color: #059669; border-color: #059669; font-size: 10px; font-weight: 700;">● ${isStreaming ? 'Live Streaming' : 'Connected'}</span>
                                <span class="tag-btn" style="font-size: 9.5px; padding: 1px 6px;">${adapterTag}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 14px; font-size: 11.5px; color: var(--text-secondary); margin-top: 2px;">
                                <span>🔋 Battery: <strong style="color: var(--text-main);">${this.batteryLevel}%</strong></span>
                                <span>Signal: <strong style="color: #059669;">${this.signalQuality} (-58 dBm)</strong></span>
                                <span>Updated: <strong style="color: var(--pink-deep);">${sigText}</strong></span>
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; align-items: center; gap: 8px;">
                        <button class="btn btn-secondary btn-sm" style="font-size: 11.5px; padding: 5px 12px;" onclick="window.FemCareBandManager.openBandStatusPanel()">
                            ⚙️ Manage Device
                        </button>
                    </div>
                </div>
            `;
        }
    },

    // ── 5. DEVICE COMPANION PAGE UI SYNCHRONIZER & FULL PAGE RENDERER ──────────
    updateDevicePageUI: function() {
        this.renderDevicePage();
    },

    renderDevicePage: function() {
        const container = document.getElementById('device-management-container');
        if (!container) return;

        const s = this.state;
        const isStreaming = (s === 'streaming');
        const isConnected = (s === 'connected' || isStreaming);
        const hasBleSupport = !!(navigator && navigator.bluetooth && typeof navigator.bluetooth.requestDevice === 'function');
        const hasDevices = this.registeredDevices && this.registeredDevices.length > 0;
        const dev = hasDevices ? this.registeredDevices[0] : (this.pairedDevice || null);

        let html = '';

        // Web Bluetooth Support Notice (if not supported in current browser)
        if (!hasBleSupport) {
            html += `
                <div class="card-panel mb-4" style="background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 16px; padding: 14px 18px; display: flex; align-items: center; gap: 12px;">
                    <span style="font-size: 20px;">ℹ️</span>
                    <div style="font-size: 13px; color: var(--text-main); line-height: 1.5;">
                        <strong>Web Bluetooth Notice:</strong> Web Bluetooth is not supported in this browser. Bluetooth pairing requires Chrome, Edge, or a Web-Bluetooth-enabled mobile browser. You can use the <strong>Developer Simulator</strong> for continuous live telemetry testing.
                    </div>
                </div>
            `;
        }

        if (dev && (dev.id || dev.device_uid || dev.dbId)) {
            // REGISTERED DEVICE CARD
            const devId = dev.id || dev.dbId;
            const devName = dev.device_name || dev.name || 'FemiCare Band';
            const devUid = dev.device_uid || dev.device_uuid || dev.id || 'FEMI-BAND-ESP32';
            const pairingStatus = dev.pairing_status || 'PAIRED';
            const batteryVal = (this.batteryLevel !== null && this.batteryLevel !== undefined) ? `${this.batteryLevel}%` : (dev.battery !== null && dev.battery !== undefined ? `${dev.battery}%` : 'Unknown');
            const fwVal = dev.firmware_version || 'v2.0.0-ble';
            const hwVal = dev.hardware_revision || dev.hardware_version || 'REV_A_ESP32';
            
            let lastSeenStr = 'Never';
            if (dev.last_seen_at) {
                const lsDate = new Date(dev.last_seen_at);
                const diffMin = Math.round((new Date() - lsDate) / 60000);
                lastSeenStr = diffMin < 1 ? 'Just now' : (diffMin < 60 ? `${diffMin} min ago` : lsDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}));
            }

            let lastSyncStr = 'Never';
            if (dev.last_sync || this.lastSavedTime) {
                const syncDate = this.lastSavedTime || new Date(dev.last_sync);
                lastSyncStr = syncDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'});
            }

            const signalVal = isConnected ? `${this.signalQuality} (-58 dBm)` : 'Offline';
            const connBadgeText = isStreaming ? '● LIVE STREAMING' : (isConnected ? '● CONNECTED' : (s === 'reconnecting' ? '● RECONNECTING' : '○ DISCONNECTED'));
            const connBadgeColor = isConnected ? '#059669' : (s === 'reconnecting' ? '#D97706' : 'var(--text-muted)');
            const connBadgeBg = isConnected ? 'rgba(16, 185, 129, 0.12)' : (s === 'reconnecting' ? 'rgba(245, 158, 11, 0.12)' : 'var(--bg-main)');

            html += `
                <div class="card-panel mb-4" style="border-radius: 24px; padding: 28px; background: linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%); border: 1px solid var(--border-color); box-shadow: 0 8px 30px rgba(34, 48, 66, 0.04);">
                    <div class="flex-between flex-wrap mb-4" style="gap: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 20px;">
                        <div style="display: flex; align-items: center; gap: 14px;">
                            <div style="width: 48px; height: 48px; border-radius: 16px; background: linear-gradient(135deg, var(--pink-soft), var(--blue-soft)); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; font-size: 24px;">
                                ⌚
                            </div>
                            <div>
                                <div style="display: flex; align-items: center; gap: 10px;">
                                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin: 0;">${devName}</h3>
                                    <button class="btn btn-secondary btn-sm" style="padding: 2px 8px; font-size: 11px; height: 26px;" onclick="window.FemCareBandManager.openRenameModal(${devId}, '${devName.replace(/'/g, "\\'")}')">
                                        ✏️ Rename
                                    </button>
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px; margin-top: 5px; flex-wrap: wrap;">
                                    <span class="tag-btn active" style="font-size: 10px; font-weight: 700; background: rgba(16, 185, 129, 0.12); color: #059669; border-color: #059669;">
                                        ● ${pairingStatus}
                                    </span>
                                    <span class="tag-btn" style="font-size: 10px; font-weight: 700; background: ${connBadgeBg}; color: ${connBadgeColor}; border-color: ${connBadgeColor};">
                                        ${connBadgeText}
                                    </span>
                                    <span class="tag-btn" style="font-size: 9.5px; padding: 1px 6px;">${this.adapterMode === 'BLE' ? 'Web Bluetooth' : 'Simulator'}</span>
                                </div>
                            </div>
                        </div>

                        <!-- Action Controls Toolbar -->
                        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                            ${isConnected ? `
                                <button class="btn btn-secondary" onclick="window.FemCareBandManager.disconnectBand()">
                                    🔌 Disconnect
                                </button>
                            ` : `
                                <button class="btn btn-primary" onclick="window.FemCareBandManager.pairBand()">
                                    ⚡ Connect Band
                                </button>
                            `}
                            <button id="device-sync-btn" class="btn btn-secondary" onclick="window.FemCareBandManager.syncBatchToBackend()">
                                🔄 Sync Telemetry
                            </button>
                            <button class="btn btn-secondary" style="color: var(--status-red); border-color: rgba(239, 68, 68, 0.3);" onclick="window.FemCareBandManager.openUnpairModal(${devId}, '${devName.replace(/'/g, "\\'")}')">
                                🗑️ Unpair Band
                            </button>
                        </div>
                    </div>

                    <!-- Device Hardware Specifications Grid -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 6px;">
                        <div class="card-panel" style="padding: 14px 16px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block; margin-bottom: 2px;">DEVICE UID</span>
                            <strong style="font-size: 13.5px; color: var(--text-main); font-family: monospace;">${devUid}</strong>
                        </div>
                        <div class="card-panel" style="padding: 14px 16px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block; margin-bottom: 2px;">🔋 BATTERY LEVEL</span>
                            <strong style="font-size: 14px; color: var(--text-main);">${batteryVal}</strong>
                        </div>
                        <div class="card-panel" style="padding: 14px 16px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block; margin-bottom: 2px;">FIRMWARE VERSION</span>
                            <strong style="font-size: 14px; color: var(--text-main);">${fwVal}</strong>
                        </div>
                        <div class="card-panel" style="padding: 14px 16px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block; margin-bottom: 2px;">HARDWARE REVISION</span>
                            <strong style="font-size: 14px; color: var(--text-main);">${hwVal}</strong>
                        </div>
                        <div class="card-panel" style="padding: 14px 16px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block; margin-bottom: 2px;">LAST SEEN</span>
                            <strong style="font-size: 13.5px; color: var(--text-main);">${lastSeenStr}</strong>
                        </div>
                        <div class="card-panel" style="padding: 14px 16px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block; margin-bottom: 2px;">LAST SYNC</span>
                            <strong style="font-size: 13.5px; color: var(--text-main);">${lastSyncStr}</strong>
                        </div>
                        <div class="card-panel" style="padding: 14px 16px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block; margin-bottom: 2px;">SIGNAL QUALITY</span>
                            <strong style="font-size: 13.5px; color: ${isConnected ? '#059669' : 'var(--text-muted)'};">${signalVal}</strong>
                        </div>
                    </div>
                </div>
            `;
        } else {
            // EMPTY STATE (NO DEVICE PAIRED)
            html += `
                <div class="card-panel mb-4" style="border-radius: 24px; padding: 40px 24px; text-align: center; background: linear-gradient(135deg, #FFFFFF 0%, #FFF5F8 100%); border: 2px dashed var(--pink-primary);">
                    <div style="width: 56px; height: 56px; border-radius: 18px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; font-size: 28px; margin: 0 auto 16px auto;">
                        ⌚
                    </div>
                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">No FemiCare Band Paired Yet</h3>
                    <p class="text-sm text-secondary" style="max-width: 480px; margin: 0 auto 20px auto; line-height: 1.6;">
                        Add your FemiCare Band to begin continuous biological monitoring, pulse waveform analysis, and automated health synchronization.
                    </p>
                    <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">
                        <button class="btn btn-primary" onclick="window.FemCareBandManager.pairBand()" style="padding: 10px 24px; font-weight: 700;">
                            Connect / Pair Band
                        </button>
                        <button class="btn btn-secondary" onclick="window.FemCareBandManager.openManualRegisterModal()" style="padding: 10px 20px;">
                            Register Band Manually
                        </button>
                    </div>
                </div>
            `;
        }

        // TWO-COLUMN DETAIL: SENSORS SPEC & PROTOCOL ADAPTER
        html += `
            <div class="two-col-layout mb-4">
                <!-- Active Bio-Sensors Card -->
                <div class="card-panel" style="border-radius: 20px; padding: 26px;">
                    <div class="flex-between mb-3">
                        <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin: 0;">Active Bio-Sensors</h3>
                        <span class="tag-btn active" style="font-size: 10px;">ESP32 Architecture</span>
                    </div>
                    <ul style="list-style: none; padding: 0; font-size: 13.5px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 12px;">
                        <li style="display: flex; align-items: center; gap: 10px;">
                            <span style="width: 24px; height: 24px; border-radius: 8px; background: rgba(5, 150, 105, 0.1); color: #059669; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;">✓</span>
                            <span><strong>Dual-wavelength Optical PPG</strong> (25 Hz HR & HRV RMSSD)</span>
                        </li>
                        <li style="display: flex; align-items: center; gap: 10px;">
                            <span style="width: 24px; height: 24px; border-radius: 8px; background: rgba(5, 150, 105, 0.1); color: #059669; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;">✓</span>
                            <span><strong>Galvanic Skin Response (GSR / EDA)</strong> (10 Hz Conductance)</span>
                        </li>
                        <li style="display: flex; align-items: center; gap: 10px;">
                            <span style="width: 24px; height: 24px; border-radius: 8px; background: rgba(5, 150, 105, 0.1); color: #059669; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;">✓</span>
                            <span><strong>Calibrated Skin Temperature Thermistor</strong> (1 Hz Continuous)</span>
                        </li>
                        <li style="display: flex; align-items: center; gap: 10px;">
                            <span style="width: 24px; height: 24px; border-radius: 8px; background: rgba(5, 150, 105, 0.1); color: #059669; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;">✓</span>
                            <span><strong>3-Axis Precision Accelerometer</strong> (50 Hz Motion Activity)</span>
                        </li>
                    </ul>
                </div>

                <!-- Hardware Protocol Adapter Card -->
                <div class="card-panel" style="border-radius: 20px; padding: 26px;">
                    <div class="flex-between mb-3">
                        <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin: 0;">Hardware Link Adapter</h3>
                        <button class="btn btn-secondary btn-sm" onclick="window.FemCareBandManager.openBandStatusPanel()">
                            Status Dialog
                        </button>
                    </div>
                    <p class="text-sm text-secondary mb-3" style="line-height: 1.5;">
                        Configure whether telemetry streams from a physical Web Bluetooth Low Energy ESP32 wristband or the simulated engine.
                    </p>
                    
                    <div class="form-group mb-4">
                        <label class="form-label" style="font-size: 12px; font-weight: 700;">Active Protocol Adapter</label>
                        <select class="form-control" style="font-size: 13px; border-radius: 12px;" onchange="window.FemCareBandManager.switchAdapterMode(this.value)">
                            <option value="BLE" ${this.adapterMode === 'BLE' ? 'selected' : ''}>Real Web Bluetooth (Hardware GATT)</option>
                            <option value="SIMULATOR" ${this.adapterMode === 'SIMULATOR' ? 'selected' : ''}>Developer Simulator (Continuous Stream)</option>
                        </select>
                    </div>

                    <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 12px; padding: 12px 14px; font-size: 12px; color: var(--text-secondary);">
                        🔒 <strong>Ownership Guard:</strong> All wearable telemetry batches sent to the server are validated against your authenticated patient session.
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;
    },

    // ── 6. RENAME DEVICE MODAL ───────────────────────────────────────────────
    openRenameModal: function(deviceId, currentName) {
        const modalId = 'device-rename-modal';
        let modal = document.getElementById(modalId);
        if (!modal) {
            modal = document.createElement('div');
            modal.id = modalId;
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-content card-panel" style="max-width: 420px; width: 100%; margin: 12% auto; border-radius: 24px; padding: 28px; background: var(--bg-card); box-shadow: 0 20px 60px rgba(34, 48, 66, 0.18);">
                <div class="flex-between mb-3">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size: 20px;">✏️</span>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0;">Rename FemiCare Band</h3>
                    </div>
                    <button class="icon-btn" onclick="window.UI.closeModal('${modalId}')">✕</button>
                </div>
                <div class="form-group mb-4">
                    <label class="form-label" style="font-size: 12px;">Band Friendly Name</label>
                    <input type="text" id="rename-device-input" class="form-control" value="${currentName || 'FemiCare Band'}" style="font-size: 14px; border-radius: 12px;" maxlength="80">
                </div>
                <div style="display:flex; gap:10px; justify-content:flex-end;">
                    <button class="btn btn-secondary" onclick="window.UI.closeModal('${modalId}')">Cancel</button>
                    <button class="btn btn-primary" onclick="window.FemCareBandManager.submitRenameDevice(${deviceId}); window.UI.closeModal('${modalId}');">
                        Save Name
                    </button>
                </div>
            </div>
        `;

        if (window.UI) window.UI.openModal(modalId);
    },

    submitRenameDevice: function(deviceId) {
        const inp = document.getElementById('rename-device-input');
        if (inp && inp.value.trim()) {
            this.renameDevice(deviceId, inp.value.trim());
        }
    },

    // ── 7. SAFE UNPAIR MODAL ──────────────────────────────────────────────────
    openUnpairModal: function(deviceId, deviceName) {
        const modalId = 'device-unpair-modal';
        let modal = document.getElementById(modalId);
        if (!modal) {
            modal = document.createElement('div');
            modal.id = modalId;
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-content card-panel" style="max-width: 440px; width: 100%; margin: 12% auto; border-radius: 24px; padding: 28px; background: var(--bg-card); box-shadow: 0 20px 60px rgba(34, 48, 66, 0.18);">
                <div style="display:flex; align-items:center; gap:12px; margin-bottom:14px;">
                    <div style="width:44px; height:44px; border-radius:14px; background:rgba(239, 68, 68, 0.1); color:#EF4444; display:flex; align-items:center; justify-content:center; font-size:22px;">
                        🗑️
                    </div>
                    <div>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0;">Unpair & Remove Band?</h3>
                        <span style="font-size: 12px; color: var(--text-secondary);">${deviceName}</span>
                    </div>
                </div>
                <p class="text-sm text-secondary mb-4" style="line-height: 1.6;">
                    Are you sure you want to unpair <strong>${deviceName}</strong>? 
                    <br><br>
                    🛡️ <strong>Health History Protected:</strong> All your historical health records, baseline trends, and cycle data will remain safely preserved in your account.
                </p>
                <div style="display:flex; gap:10px; justify-content:flex-end;">
                    <button class="btn btn-secondary" onclick="window.UI.closeModal('${modalId}')">Cancel</button>
                    <button class="btn btn-primary" style="background:#EF4444; border-color:#EF4444; color:#fff;" onclick="window.FemCareBandManager.unpairDevice(${deviceId}); window.UI.closeModal('${modalId}');">
                        Unpair Device
                    </button>
                </div>
            </div>
        `;

        if (window.UI) window.UI.openModal(modalId);
    },

    // ── 8. MANUAL DEVICE REGISTRATION MODAL ────────────────────────────────────
    openManualRegisterModal: function() {
        const modalId = 'device-register-modal';
        let modal = document.getElementById(modalId);
        if (!modal) {
            modal = document.createElement('div');
            modal.id = modalId;
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-content card-panel" style="max-width: 440px; width: 100%; margin: 10% auto; border-radius: 24px; padding: 28px; background: var(--bg-card); box-shadow: 0 20px 60px rgba(34, 48, 66, 0.18);">
                <div class="flex-between mb-3">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size: 20px;">⌚</span>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0;">Register FemiCare Band</h3>
                    </div>
                    <button class="icon-btn" onclick="window.UI.closeModal('${modalId}')">✕</button>
                </div>
                <div class="form-group mb-3">
                    <label class="form-label" style="font-size: 12px;">Device UUID / MAC Address</label>
                    <input type="text" id="reg-device-uuid" class="form-control" placeholder="e.g. FC-BAND-A101" style="font-size: 13.5px; border-radius: 12px;">
                </div>
                <div class="form-group mb-4">
                    <label class="form-label" style="font-size: 12px;">Device Custom Name</label>
                    <input type="text" id="reg-device-name" class="form-control" placeholder="e.g. My FemiCare Band" value="My FemiCare Band" style="font-size: 13.5px; border-radius: 12px;">
                </div>
                <div style="display:flex; gap:10px; justify-content:flex-end;">
                    <button class="btn btn-secondary" onclick="window.UI.closeModal('${modalId}')">Cancel</button>
                    <button class="btn btn-primary" onclick="window.FemCareBandManager.submitManualRegister(); window.UI.closeModal('${modalId}');">
                        Register Device
                    </button>
                </div>
            </div>
        `;

        if (window.UI) window.UI.openModal(modalId);
    },

    submitManualRegister: async function() {
        const uuidInp = document.getElementById('reg-device-uuid');
        const nameInp = document.getElementById('reg-device-name');
        const uuid = uuidInp ? uuidInp.value.trim() : '';
        const name = nameInp ? nameInp.value.trim() : 'My FemiCare Band';

        if (!uuid) {
            if (window.UI) window.UI.showToast('Please enter a valid Device UUID.', 'warning');
            return;
        }

        if (window.ApiClient) {
            try {
                const res = await window.ApiClient.post('/devices/register', {
                    device_uuid: uuid,
                    device_name: name,
                    hardware_version: 'REV_A_ESP32',
                    firmware_version: 'v2.0.0-ble'
                });
                if (res && res.success) {
                    await this.loadUserDevices();
                    this.renderDevicePage();
                    if (window.UI) window.UI.showToast('FemiCare Band registered successfully.', 'success');
                }
            } catch (err) {
                console.warn('[BandManager] Registration failed:', err);
                if (window.UI) window.UI.showToast(err.message || 'Device registration failed.', 'error');
            }
        }
    },

    // ── 9. POLISHED BAND STATUS PANEL MODAL ───────────────────────────────────
    openBandStatusPanel: function() {
        const modalId = 'band-connection-center-modal';
        let modal = document.getElementById(modalId);
        if (!modal) {
            modal = document.createElement('div');
            modal.id = modalId;
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        const s = this.state;
        const isStreaming = (s === 'streaming');
        const isConnected = (s === 'connected' || isStreaming);
        const isIdle = (s === 'idle' || s === 'unavailable');
        const devName = this.pairedDevice ? this.pairedDevice.name : (isIdle ? 'No Band Paired' : 'FemiCare Band');
        const lastSavedStr = this.lastSavedTime ? `${this.lastSavedTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}` : 'Recent';
        const batteryText = (this.batteryLevel !== null && this.batteryLevel !== undefined) ? `${this.batteryLevel}%` : 'Unknown';

        modal.innerHTML = `
            <div class="modal-content card-panel" style="max-width: 480px; width: 100%; margin: 8% auto; border-radius: 26px; padding: 30px; background: var(--bg-card); box-shadow: 0 24px 60px rgba(34, 48, 66, 0.16); position: relative;">
                <div class="flex-between mb-3">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div style="width:38px; height:38px; border-radius:12px; background:linear-gradient(135deg, var(--pink-soft), var(--blue-soft)); color:var(--pink-deep); display:flex; align-items:center; justify-content:center; font-size:18px;">
                            ⌚
                        </div>
                        <div>
                            <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0;">Band Status Panel</h3>
                            <span style="font-size: 11.5px; color: var(--text-secondary);">${devName}</span>
                        </div>
                    </div>
                    <button class="icon-btn" onclick="window.UI.closeModal('${modalId}')">✕</button>
                </div>

                <!-- Live Status Banner -->
                <div class="card-panel mb-3" style="padding: 14px 18px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 14px;">
                    <div class="flex-between">
                        <span style="font-size: 12.5px; font-weight: 700; color: var(--text-secondary);">Current Hardware State</span>
                        <span class="tag-btn active" style="font-size: 11px; ${isConnected ? 'background:rgba(16,185,129,0.12); color:#059669; border-color:#059669;' : 'background:rgba(239,68,68,0.1); color:#EF4444;'}">
                            ${s.toUpperCase()}
                        </span>
                    </div>
                </div>

                <!-- Telemetry Stats Grid -->
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 20px;">
                    <div class="card-panel" style="padding: 12px 14px; background: var(--bg-main); border-radius: 12px;">
                        <span style="font-size: 11px; color: var(--text-muted); display: block;">🔋 Battery Level</span>
                        <strong style="font-size: 16px; color: var(--text-main);">${batteryText}</strong>
                    </div>
                    <div class="card-panel" style="padding: 12px 14px; background: var(--bg-main); border-radius: 12px;">
                        <span style="font-size: 11px; color: var(--text-muted); display: block;">📶 Signal Quality</span>
                        <strong style="font-size: 16px; color: ${isConnected ? '#059669' : 'var(--text-muted)'};">${isConnected ? `${this.signalQuality} (-58 dBm)` : 'Offline'}</strong>
                    </div>
                    <div class="card-panel" style="padding: 12px 14px; background: var(--bg-main); border-radius: 12px;">
                        <span style="font-size: 11px; color: var(--text-muted); display: block;">⏱️ Last Sensor Data</span>
                        <strong style="font-size: 14px; color: var(--text-main);">${this.getTimeSinceLastSampleText()}</strong>
                    </div>
                    <div class="card-panel" style="padding: 12px 14px; background: var(--bg-main); border-radius: 12px;">
                        <span style="font-size: 11px; color: var(--text-muted); display: block;">💾 Auto-Persisted</span>
                        <strong style="font-size: 14px; color: var(--text-main);">${lastSavedStr}</strong>
                    </div>
                </div>

                <!-- Protocol Switcher -->
                <div class="form-group mb-4">
                    <label class="form-label" style="font-size: 12px;">Hardware Protocol Adapter</label>
                    <select id="conn-center-adapter-select" class="form-control" style="font-size: 13px;" onchange="window.FemCareBandManager.switchAdapterMode(this.value)">
                        <option value="BLE" ${this.adapterMode === 'BLE' ? 'selected' : ''}>Real Web Bluetooth Low Energy (Hardware GATT)</option>
                        <option value="SIMULATOR" ${this.adapterMode === 'SIMULATOR' ? 'selected' : ''}>Developer Simulator (Continuous Stream)</option>
                    </select>
                </div>

                <!-- Action Controls -->
                <div style="display: flex; gap: 10px; flex-direction: column;">
                    ${isIdle ? `
                        <button class="btn btn-primary" onclick="window.FemCareBandManager.pairBand(); window.UI.closeModal('${modalId}');">
                            Connect Band
                        </button>
                    ` : (isConnected ? `
                        <div style="display:flex; gap:10px;">
                            <button class="btn btn-secondary" style="flex:1;" onclick="window.FemCareBandManager.syncBatchToBackend()">
                                🔄 Sync Telemetry
                            </button>
                            <button class="btn btn-secondary" style="flex:1;" onclick="window.FemCareBandManager.disconnectBand(); window.UI.closeModal('${modalId}');">
                                🔌 Disconnect Band
                            </button>
                        </div>
                        <button class="btn btn-secondary" style="color:var(--status-red); border-color:rgba(239,68,68,0.25); font-size:12px;" onclick="window.FemCareBandManager.forgetBand(); window.UI.closeModal('${modalId}');">
                            Unpair Device
                        </button>
                    ` : `
                        <div style="display:flex; gap:10px;">
                            <button class="btn btn-primary" style="flex:1;" onclick="window.FemCareBandManager.attemptAutoReconnect(); window.UI.closeModal('${modalId}');">
                                ⚡ Reconnect Band
                            </button>
                            <button class="btn btn-secondary" style="flex:1;" onclick="window.FemCareBandManager.pairBand(); window.UI.closeModal('${modalId}');">
                                Pair New Band
                            </button>
                        </div>
                    `)}
                </div>
            </div>
        `;

        if (window.UI) window.UI.openModal(modalId);
    }

};

document.addEventListener('DOMContentLoaded', () => {
    window.FemCareBandManager.init();
});
