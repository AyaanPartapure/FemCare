// FemCare Band — Hardware & BLE Configuration Layer (Protocol V2)
// Defines authoritative GATT Services, Characteristics, scale factors, sample rates & protocol bounds

window.FemCareBandConfig = {
    PROTOCOL_VERSION: 2,
    SUMMARY_PACKET_LENGTH: 20,

    // Expected device name prefixes for discovery filtering
    DEVICE_NAME_PREFIXES: ['FemCare Band Pro', 'FemCare Band', 'FemCare', 'FB-100', 'FB-200', 'FemCareBand'],

    // Authoritative 128-Bit BLE GATT Service UUIDs
    SERVICES: {
        // Master FemCare Multi-Sensor Device Service
        FEMCARE_PRIMARY: '0000fc00-0000-1000-8000-00805f9b34fb',
        FEMCARE_TELEMETRY: '0000fc00-0000-1000-8000-00805f9b34fb',

        // Standard Bluetooth SIG Interoperability Services
        HEART_RATE: '0000180d-0000-1000-8000-00805f9b34fb',         // 0x180D
        BATTERY: '0000180f-0000-1000-8000-00805f9b34fb',            // 0x180F
        DEVICE_INFO: '0000180a-0000-1000-8000-00805f9b34fb',        // 0x180A
        HEALTH_THERMOMETER: '00001809-0000-1000-8000-00805f9b34fb'  // 0x1809
    },

    // Characteristics UUIDs (Protocol V2)
    CHARACTERISTICS: {
        // Protocol V2 Custom Characteristics
        DEVICE_INFO: '0000fc01-0000-1000-8000-00805f9b34fb',         // Read hardware/firmware info
        TELEMETRY_SUMMARY: '0000fc02-0000-1000-8000-00805f9b34fb',   // 20-byte Compact Telemetry Frame (Notify)
        ACTIVITY_SUMMARY: '0000fc03-0000-1000-8000-00805f9b34fb',    // Motion / Step summary
        COMMAND_ENDPOINT: '0000fc04-0000-1000-8000-00805f9b34fb',    // Haptic / Config commands
        TIME_SYNC: '0000fc05-0000-1000-8000-00805f9b34fb',           // UTC Epoch write/read
        HISTORY_BACKFILL: '0000fc06-0000-1000-8000-00805f9b34fb',    // Offline journal stream
        RAW_DEBUG: '0000fc07-0000-1000-8000-00805f9b34fb',           // Raw photodiode waveform

        // Standard GATT Characteristics (Interoperability)
        HEART_RATE_MEASUREMENT: '00002a37-0000-1000-8000-00805f9b34fb', // 0x2A37
        BATTERY_LEVEL: '00002a19-0000-1000-8000-00805f9b34fb',          // 0x2A19
        TEMPERATURE_MEASUREMENT: '00002a1c-0000-1000-8000-00805f9b34fb'// 0x2A1C
    },

    // Protocol V2 Binary Scaling Factors
    SCALING: {
        HRV_RMSSD: 0.1,    // 1 unit = 0.1 ms (e.g. 552 -> 55.2 ms)
        EDA_GSR: 0.01,     // 1 unit = 0.01 µS (e.g. 231 -> 2.31 µS)
        TEMPERATURE: 0.01  // 1 unit = 0.01 °C (e.g. 3582 -> 35.82 °C)
    },

    // Sampling Rates & Operational Timings
    SAMPLING: {
        PPG_HZ: 25,              // 25 Hz Optical PPG stream
        EDA_HZ: 10,              // 10 Hz Galvanic Conductance stream
        TEMP_HZ: 0.05,           // Periodic Skin Temperature (every 20s)
        IMU_HZ: 50,              // 50 Hz 3-Axis Accelerometer
        PERSIST_INTERVAL_MS: 10000, // Periodic backend upload every 10s
        LIVE_BUFFER_SIZE: 300,   // Rolling in-memory waveform buffer length
        STALE_SIGNAL_THRESHOLD_MS: 8000 // Mark signal stale if no sample for 8s
    },

    // Reconnection & Exponential Backoff Timings
    RECONNECT: {
        INITIAL_DELAY_MS: 1000,
        DELAYS_MS: [1000, 2000, 5000, 10000],
        MAX_RETRIES: 6,
        POLL_AVAILABLE_INTERVAL_MS: 15000
    },

    // Physiological Range Validation (Rejects Corrupt BLE Packets)
    BOUNDS: {
        HEART_RATE: { min: 40, max: 220, unit: 'bpm' },
        SPO2: { min: 80.0, max: 100.0, unit: '%' },
        HRV: { min: 10.0, max: 200.0, unit: 'ms' },
        EDA_GSR: { min: 0.1, max: 15.0, unit: 'µS' },
        TEMPERATURE: { min: 34.0, max: 41.0, unit: '°C' },
        BATTERY: { min: 0, max: 100, unit: '%' }
    },

    // Safe LocalStorage Keys
    STORAGE_KEYS: {
        PAIRED_DEVICE_ID: 'femcare_band_paired_id',
        PAIRED_DEVICE_NAME: 'femcare_band_paired_name',
        IS_PAIRED: 'femcare_band_is_paired',
        ADAPTER_MODE: 'femcare_band_adapter_mode', // 'BLE' or 'SIMULATOR'
        LAST_SYNC_TIME: 'femcare_band_last_sync',
        LAST_ACK_SEQUENCE: 'femcare_band_last_ack_seq',
        SESSION_ID: 'femcare_band_session_id'
    }
};
