// FemCare Band — Sensor Packet Parser & Physiological Data Validator (Protocol V2)
// Decodes 20-byte Protocol V2 binary frames with CRC-8 validation, sequence tracking, and strict bounds checking

window.FemCareBandParser = {
    lastSequence: null,
    droppedPacketsTotal: 0,

    // Calculate Dallas/Maxim CRC-8 (Polynomial: x^8 + x^5 + x^4 + 1 -> 0x31)
    calculateCRC8: function(uint8Array, length) {
        let crc = 0x00;
        const len = length !== undefined ? length : uint8Array.length;
        for (let i = 0; i < len; i++) {
            crc ^= uint8Array[i];
            for (let j = 0; j < 8; j++) {
                if (crc & 0x80) {
                    crc = ((crc << 1) ^ 0x31) & 0xFF;
                } else {
                    crc = (crc << 1) & 0xFF;
                }
            }
        }
        return crc;
    },

    // Parse Protocol V2 20-Byte Compact Health Summary Frame (0xFC02)
    parseProtocolV2SummaryFrame: function(dataView) {
        if (!dataView || dataView.byteLength < 20) {
            console.warn('[FemCareBandParser] Invalid frame length:', dataView ? dataView.byteLength : 0);
            return null;
        }

        const uint8Array = new Uint8Array(dataView.buffer, dataView.byteOffset, 20);

        // 1. Verify CRC-8 Dallas/Maxim over first 19 bytes
        const expectedCRC = uint8Array[19];
        const calculatedCRC = this.calculateCRC8(uint8Array, 19);
        if (expectedCRC !== calculatedCRC) {
            console.error(`[FemCareBandParser] CRC-8 mismatch! Expected: 0x${expectedCRC.toString(16)}, Calculated: 0x${calculatedCRC.toString(16)}`);
            return null;
        }

        // 2. Protocol Version Check (Strict Protocol V2 = 0x02)
        const protoVer = uint8Array[0];
        if (protoVer !== 2) {
            console.warn('[FemCareBandParser] Unsupported protocol version:', protoVer, '(Expected 2)');
            return null;
        }

        const frameType = uint8Array[1]; // 0x01 = Live, 0x02 = Backfill

        // 3. Sequence Number & Drop / Duplicate Detection (Uint16 LE)
        const sequence = dataView.getUint16(2, /* littleEndian */ true);
        if (this.lastSequence !== null) {
            if (sequence < this.lastSequence && (this.lastSequence - sequence) > 30000) {
                console.info(`[FemCareBandParser] Sequence rollover/reset detected: ${this.lastSequence} -> ${sequence}`);
            } else if (sequence <= this.lastSequence) {
                console.warn(`[FemCareBandParser] Duplicate or out-of-order packet ignored (seq: ${sequence}, last: ${this.lastSequence})`);
                return null;
            } else {
                const expectedSeq = (this.lastSequence + 1) & 0xFFFF;
                if (sequence !== expectedSeq) {
                    const dropped = (sequence - expectedSeq) & 0xFFFF;
                    this.droppedPacketsTotal += dropped;
                    console.warn(`[FemCareBandParser] Sequence gap detected: missed ${dropped} packet(s) (Expected ${expectedSeq}, got ${sequence})`);
                }
            }
        }
        this.lastSequence = sequence;

        // 4. Timestamp (Uint32 LE)
        const epochSec = dataView.getUint32(4, true);
        const capturedAt = (epochSec > 1600000000) ? new Date(epochSec * 1000).toISOString() : new Date().toISOString();

        // 5. Biometric Measurements (0 = Null / Out of contact)
        const rawHR = dataView.getUint8(8);
        const hr = (rawHR >= 40 && rawHR <= 220) ? rawHR : null;

        const rawSpO2 = dataView.getUint8(9);
        const spo2 = (rawSpO2 >= 80 && rawSpO2 <= 100) ? rawSpO2 : null;

        const rawHRV = dataView.getUint16(10, true);
        const hrv = (rawHRV > 0) ? Number((rawHRV * 0.1).toFixed(1)) : null;

        const rawEDA = dataView.getUint16(12, true);
        const gsr = (rawEDA > 0) ? Number((rawEDA * 0.01).toFixed(2)) : null;

        const rawTemp = dataView.getUint16(14, true);
        const temp = (rawTemp >= 3000 && rawTemp <= 4500) ? Number((rawTemp * 0.01).toFixed(2)) : null;

        // 6. Motion & Quality Bitmask (Byte 16)
        const mqFlags = dataView.getUint8(16);
        const motionCode = mqFlags & 0x03;
        const qualityCode = (mqFlags >> 2) & 0x03;
        const contactDetected = (mqFlags & 0x10) !== 0;
        const motionArtifact = (mqFlags & 0x20) !== 0;

        const motionLabels = ['Resting', 'Light Movement', 'Moderate Activity', 'High Activity'];
        const qualityLabels = ['good', 'fair', 'poor', 'unavailable'];

        // 7. Battery & Status Flags (Bytes 17 & 18)
        const battery = dataView.getUint8(17);
        const statusFlags = dataView.getUint8(18);
        const timeSynced = (statusFlags & 0x01) !== 0;
        const isCharging = (statusFlags & 0x02) !== 0;

        return {
            protocolVersion: protoVer,
            frameType: frameType,
            sequence: sequence,
            capturedAt: capturedAt,
            metrics: {
                heartRate: hr,
                spo2: spo2,
                hrvRmssd: hrv,
                eda: gsr,
                skinTemperature: temp,
                motion: motionLabels[motionCode] || 'Resting'
            },
            battery: (battery >= 0 && battery <= 100) ? battery : null,
            quality: {
                overall: qualityLabels[qualityCode] || 'good',
                contact: contactDetected,
                motionArtifact: motionArtifact,
                timeSynced: timeSynced,
                isCharging: isCharging
            },
            source: 'physical_band'
        };
    },

    // Parse Standard Bluetooth SIG Heart Rate Measurement (0x2A37)
    parseHeartRateMeasurement: function(dataView) {
        if (!dataView || dataView.byteLength < 2) return null;

        const flags = dataView.getUint8(0);
        const is16Bit = (flags & 0x01) !== 0;
        const contactDetected = (flags & 0x06) === 0x06;

        let offset = 1;
        let hr = 0;

        if (is16Bit && dataView.byteLength >= offset + 2) {
            hr = dataView.getUint16(offset, true);
            offset += 2;
        } else if (dataView.byteLength >= offset + 1) {
            hr = dataView.getUint8(offset);
            offset += 1;
        }

        return {
            hr: (hr >= 40 && hr <= 220) ? hr : null,
            contact: contactDetected,
            timestamp: new Date().toISOString()
        };
    },

    // Parse Standard Battery Level (0x2A19)
    parseBatteryLevel: function(dataView) {
        if (!dataView || dataView.byteLength < 1) return null;
        const battery = dataView.getUint8(0);
        return (battery >= 0 && battery <= 100) ? battery : null;
    },

    // Parse Standard Health Thermometer (0x2A1C)
    parseTemperature: function(dataView) {
        if (!dataView || dataView.byteLength < 5) return null;
        const flags = dataView.getUint8(0);
        const isFahrenheit = (flags & 0x01) !== 0;

        const mantissa = dataView.getInt32(1, true) & 0x00FFFFFF;
        const exponent = dataView.getInt8(4);
        let temp = mantissa * Math.pow(10, exponent);

        if (isFahrenheit) temp = (temp - 32) * (5 / 9);

        return (temp >= 34.0 && temp <= 41.0) ? Number(temp.toFixed(2)) : null;
    }
};
