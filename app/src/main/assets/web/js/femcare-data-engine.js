// FemCare Central Wearable Data Engine & Centralized State Synchronizer (Stage 6)
// Strictly enforces separation of genuine telemetry from developer simulator mode.

window.DataEngine = {
    state: {
        mode: 'LIVE', // 'LIVE', 'SIMULATOR', 'HISTORY', 'GENERAL'
        deviceStatus: 'DISCONNECTED',
        battery: null,
        signalQuality: 'Unknown',
        lastSyncTime: null,
        liveData: null,
        buffers: {
            hr: [],
            spo2: [],
            hrv: [],
            gsr: [],
            temp: []
        },
        history: []
    },
    tickInterval: null,

    init: async function() {
        await this.syncWithBackend();
        
        if (this.tickInterval) clearInterval(this.tickInterval);
        this.tickInterval = setInterval(() => this.tick(), 2500);
        
        this.broadcast('femcare:engineReady');
    },

    syncWithBackend: async function() {
        if (!window.ApiClient || !window.ApiClient.getToken()) return;
        try {
            // 1. Device Status
            const devRes = await window.ApiClient.get('/device/status').catch(() => null);
            if (devRes && devRes.device) {
                this.state.deviceStatus = devRes.device.connection_status || devRes.device.device_status || 'DISCONNECTED';
                this.state.battery = devRes.device.battery ?? devRes.device.battery_level ?? null;
                if (devRes.device.last_sync) {
                    this.state.lastSyncTime = new Date(devRes.device.last_sync);
                }
            }

            // 2. Wearable History
            const histRes = await window.ApiClient.get('/wearable/history', { days: 30 }).catch(() => null);
            if (histRes && histRes.records && histRes.records.length > 0) {
                this.state.history = histRes.records;
                
                // Extract genuine buffer history
                const recent = histRes.records.slice(-15);
                this.state.buffers.hr = recent.map(r => r.heart_rate).filter(v => v !== null && v !== undefined);
                this.state.buffers.spo2 = recent.map(r => r.spo2).filter(v => v !== null && v !== undefined);
                this.state.buffers.hrv = recent.map(r => r.hrv).filter(v => v !== null && v !== undefined);
                this.state.buffers.gsr = recent.map(r => r.gsr).filter(v => v !== null && v !== undefined);
                this.state.buffers.temp = recent.map(r => r.temperature).filter(v => v !== null && v !== undefined);
            } else {
                this.state.history = [];
                this.state.buffers = { hr: [], spo2: [], hrv: [], gsr: [], temp: [] };
            }

            // 3. Latest Genuine Reading
            const latestRes = await window.ApiClient.get('/wearable/latest').catch(() => null);
            if (latestRes && latestRes.data) {
                const d = latestRes.data;
                this.state.liveData = {
                    hr: d.heart_rate ?? null,
                    spo2: d.spo2 ?? null,
                    hrv: d.hrv ?? null,
                    gsr: d.gsr ?? null,
                    stress: d.stress ?? null,
                    temp: d.temperature ?? null,
                    steps: d.steps ?? null,
                    activity: d.activity_type || (d.activity ? (d.activity > 30 ? 'Active Movement' : 'Resting / Light Movement') : 'Resting'),
                    motion: d.motion || 'Resting',
                    timestamp: d.timestamp || d.captured_at || new Date().toISOString()
                };
            } else {
                this.state.liveData = null;
            }

            this.updateDataMode();
            this.broadcastDataUpdate();
        } catch (e) {
            console.warn('[Data Engine] Backend sync note:', e);
        }
    },

    connectDevice: async function() {
        try {
            const res = await window.ApiClient.post('/device/connect');
            this.state.deviceStatus = 'CONNECTED';
            this.state.lastSyncTime = new Date();
            this.updateDataMode();
            this.broadcast('femcare:deviceStatusChanged', { status: 'CONNECTED' });
            await this.syncWithBackend();
            if (window.UI) window.UI.showToast('FemCare Band connected (BLE telemetry active).', 'success');
            return res;
        } catch (err) {
            if (window.UI) window.UI.showToast('Failed to connect band.', 'error');
        }
    },

    disconnectDevice: async function() {
        try {
            const res = await window.ApiClient.post('/device/disconnect');
            this.state.deviceStatus = 'DISCONNECTED';
            this.updateDataMode();
            this.broadcast('femcare:deviceStatusChanged', { status: 'DISCONNECTED' });
            this.broadcastDataUpdate();
            if (window.UI) window.UI.showToast('FemCare Band disconnected.', 'info');
            return res;
        } catch (err) {
            if (window.UI) window.UI.showToast('Failed to disconnect band.', 'error');
        }
    },

    updateDataMode: function() {
        const isDemoUser = window.AuthManager && window.AuthManager.currentUser && window.AuthManager.currentUser.is_demo;
        if (isDemoUser) {
            this.state.mode = 'DEMO';
            this.state.deviceStatus = 'CONNECTED';
        } else if (this.state.deviceStatus === 'CONNECTED') {
            this.state.mode = 'LIVE';
        } else if (this.state.history.length > 0) {
            this.state.mode = 'HISTORY';
        } else {
            this.state.mode = 'GENERAL';
        }
    },

    appendBuffer: function(key, val) {
        if (!this.state.buffers[key]) this.state.buffers[key] = [];
        if (val !== null && val !== undefined) {
            this.state.buffers[key].push(val);
            if (this.state.buffers[key].length > 30) {
                this.state.buffers[key].shift();
            }
        }
    },

    broadcast: function(eventName, detail = {}) {
        document.dispatchEvent(new CustomEvent(eventName, { detail }));
    },

    broadcastDataUpdate: function() {
        this.broadcast('femcare:dataUpdated', {
            mode: this.state.mode,
            deviceStatus: this.state.deviceStatus,
            battery: this.state.battery,
            signal: this.state.signalQuality,
            lastSync: this.state.lastSyncTime,
            live: this.getCurrentData(),
            buffers: this.state.buffers,
            history: this.getHistory()
        });
    },

    getCurrentData: function() {
        return this.state.liveData;
    },

    getHistory: function() {
        return this.state.history;
    },

    tick: function() {
        // Only run simulated variations when explicitly in developer SIMULATOR mode
        if (this.state.mode !== 'SIMULATOR') return;

        if (this.state.liveData) {
            const dHr = Math.floor(Math.random() * 3) - 1;
            this.state.liveData.hr = Math.max(60, Math.min(95, (this.state.liveData.hr || 72) + dHr));

            const dGsr = (Math.random() * 0.16) - 0.08;
            this.state.liveData.gsr = Number(Math.max(1.2, Math.min(5.5, (this.state.liveData.gsr || 2.4) + dGsr)).toFixed(2));

            const dHrv = Math.floor(Math.random() * 3) - 1;
            this.state.liveData.hrv = Math.max(45, Math.min(85, (this.state.liveData.hrv || 65) + dHrv));

            const dTemp = (Math.random() * 0.02) - 0.01;
            this.state.liveData.temp = Number(Math.max(36.3, Math.min(37.1, (this.state.liveData.temp || 36.6) + dTemp)).toFixed(2));

            this.state.liveData.timestamp = new Date().toISOString();

            this.appendBuffer('hr', this.state.liveData.hr);
            this.appendBuffer('spo2', this.state.liveData.spo2);
            this.appendBuffer('hrv', this.state.liveData.hrv);
            this.appendBuffer('gsr', this.state.liveData.gsr);
            this.appendBuffer('temp', this.state.liveData.temp);

            this.broadcastDataUpdate();
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.DataEngine.init();
});
