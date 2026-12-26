/**
 * FemCare Durable Queue — Lightweight Native IndexedDB Telemetry Persistence Store
 * Stage H17 — Resilient Offline Queue & Recovery System
 * 
 * Flow:
 *   BLE / Simulator sample -> validate & normalize -> save to IndexedDB queue -> attempt batch API upload
 *   -> server confirms success -> remove confirmed records from IndexedDB.
 * 
 * Features:
 *   - Native IndexedDB (no external library dependencies).
 *   - Bounded Queue Storage Limit (MAX 2,000 records). Oldest dropped with metric counter on overflow.
 *   - User Data Isolation (records tagged with userId, queried strictly per user).
 *   - Device Isolation (records tagged with deviceId).
 *   - Timestamp Preservation (measurement timestamp preserved as captured_at).
 *   - Retry & Corrupt Record Handling (bounded retries, un-retriable corrupt records dropped).
 *   - Zero Security Secrets (telemetry payload only).
 */

(function(window) {
    'use strict';

    const DB_NAME = 'FemCareDurableStorage';
    const DB_VERSION = 1;
    const STORE_NAME = 'pending_telemetry';
    const MAX_QUEUE_SIZE = 2000;
    const MAX_RETRIES = 5;

    let dbPromise = null;

    function getDB() {
        if (!dbPromise) {
            dbPromise = new Promise((resolve) => {
                if (!window.indexedDB) {
                    console.warn('[DurableQueue] IndexedDB not supported. Falling back to transient storage.');
                    resolve(null);
                    return;
                }
                const request = window.indexedDB.open(DB_NAME, DB_VERSION);
                request.onerror = (evt) => {
                    console.error('[DurableQueue] IndexedDB open error:', evt.target.error);
                    resolve(null);
                };
                request.onsuccess = (evt) => {
                    resolve(evt.target.result);
                };
                request.onupgradeneeded = (evt) => {
                    const db = evt.target.result;
                    if (!db.objectStoreNames.contains(STORE_NAME)) {
                        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
                        store.createIndex('userId', 'userId', { unique: false });
                        store.createIndex('deviceId', 'deviceId', { unique: false });
                        store.createIndex('queuedAt', 'queuedAt', { unique: false });
                        store.createIndex('status', 'status', { unique: false });
                    }
                };
            });
        }
        return dbPromise;
    }

    const FemCareDurableQueue = {
        droppedCount: 0,

        init: async function() {
            const db = await getDB();
            if (db) {
                console.log('[DurableQueue] IndexedDB initialized successfully.');
            }
            return !!db;
        },

        enqueue: async function(record) {
            if (!record) return null;
            const db = await getDB();

            const currentUserId = record.userId || (window.AuthManager?.getCurrentUser()?.id || 0);

            // Prepare normalized durable queue item
            const item = {
                userId: currentUserId,
                deviceId: record.deviceId || record.device_id || 'FEMI-BAND-ESP32',
                protocolVersion: record.protocolVersion || record.protocol_version || 2,
                sequence: record.sequence || record.sequence_number || 0,
                captured_at: record.captured_at || record.timestamp || new Date().toISOString(),
                heart_rate: record.heart_rate !== undefined ? record.heart_rate : null,
                spo2: record.spo2 !== undefined ? record.spo2 : null,
                hrv: record.hrv !== undefined ? record.hrv : null,
                gsr: record.gsr !== undefined ? record.gsr : null,
                temperature: record.temperature !== undefined ? record.temperature : (record.temp !== undefined ? record.temp : null),
                motion: record.motion || 'Resting',
                steps: record.steps !== undefined ? record.steps : null,
                quality_status: record.quality_status || 'good',
                battery_percent: record.battery_percent !== undefined ? record.battery_percent : null,
                source: record.source || 'physical_band',
                queuedAt: new Date().toISOString(),
                retryCount: 0,
                status: 'pending'
            };

            if (!db) {
                if (!window._femcareTransientQueue) window._femcareTransientQueue = [];
                window._femcareTransientQueue.push(item);
                if (window._femcareTransientQueue.length > MAX_QUEUE_SIZE) {
                    window._femcareTransientQueue.shift();
                    this.droppedCount++;
                }
                return item;
            }

            return new Promise((resolve) => {
                const tx = db.transaction([STORE_NAME], 'readwrite');
                const store = tx.objectStore(STORE_NAME);

                const countReq = store.count();
                countReq.onsuccess = () => {
                    if (countReq.result >= MAX_QUEUE_SIZE) {
                        const cursorReq = store.openCursor();
                        cursorReq.onsuccess = (e) => {
                            const cursor = e.target.result;
                            if (cursor) {
                                store.delete(cursor.key);
                                this.droppedCount++;
                                console.warn('[DurableQueue] Storage limit reached. Dropped oldest pending record.', { totalDropped: this.droppedCount });
                            }
                        };
                    }

                    const addReq = store.add(item);
                    addReq.onsuccess = (e) => {
                        item.id = e.target.result;
                        resolve(item);
                    };
                    addReq.onerror = (e) => {
                        console.error('[DurableQueue] Failed to enqueue record:', e.target.error);
                        resolve(null);
                    };
                };
            });
        },

        getPendingRecords: async function(userId, limit = 50) {
            const currentUserId = userId || (window.AuthManager?.getCurrentUser()?.id || 0);
            const db = await getDB();

            if (!db) {
                const transient = (window._femcareTransientQueue || []).filter(r => r.userId === currentUserId && r.status !== 'corrupt');
                return transient.slice(0, limit);
            }

            return new Promise((resolve) => {
                const tx = db.transaction([STORE_NAME], 'readonly');
                const store = tx.objectStore(STORE_NAME);
                const index = store.index('userId');
                const range = IDBKeyRange.only(currentUserId);
                const req = index.openCursor(range);
                const results = [];

                req.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor && results.length < limit) {
                        const val = cursor.value;
                        if (val.status !== 'corrupt' && (val.retryCount || 0) < MAX_RETRIES) {
                            results.push(val);
                        }
                        cursor.continue();
                    } else {
                        resolve(results);
                    }
                };
                req.onerror = () => resolve([]);
            });
        },

        removeConfirmedRecords: async function(recordIds) {
            if (!Array.isArray(recordIds) || recordIds.length === 0) return true;
            const db = await getDB();

            if (!db) {
                if (window._femcareTransientQueue) {
                    window._femcareTransientQueue = window._femcareTransientQueue.filter(r => !recordIds.includes(r.id));
                }
                return true;
            }

            return new Promise((resolve) => {
                const tx = db.transaction([STORE_NAME], 'readwrite');
                const store = tx.objectStore(STORE_NAME);

                recordIds.forEach(id => {
                    if (id !== undefined && id !== null) {
                        store.delete(id);
                    }
                });

                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        },

        markFailedRecords: async function(recordIds) {
            if (!Array.isArray(recordIds) || recordIds.length === 0) return;
            const db = await getDB();
            if (!db) return;

            const tx = db.transaction([STORE_NAME], 'readwrite');
            const store = tx.objectStore(STORE_NAME);

            recordIds.forEach(id => {
                const getReq = store.get(id);
                getReq.onsuccess = () => {
                    const record = getReq.result;
                    if (record) {
                        record.retryCount = (record.retryCount || 0) + 1;
                        if (record.retryCount >= MAX_RETRIES) {
                            record.status = 'corrupt';
                            console.warn(`[DurableQueue] Record ${id} exceeded max retries (${MAX_RETRIES}). Quarantining.`);
                        }
                        store.put(record);
                    }
                };
            });
        },

        clearUserQueue: async function(userId) {
            const db = await getDB();
            if (!db) {
                if (window._femcareTransientQueue) {
                    window._femcareTransientQueue = window._femcareTransientQueue.filter(r => r.userId !== userId);
                }
                return;
            }

            const tx = db.transaction([STORE_NAME], 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            const index = store.index('userId');
            const range = IDBKeyRange.only(userId);
            const req = index.openCursor(range);

            req.onsuccess = (e) => {
                const cursor = e.target.result;
                if (cursor) {
                    store.delete(cursor.primaryKey);
                    cursor.continue();
                }
            };
        },

        getQueueStats: async function(userId) {
            const records = await this.getPendingRecords(userId, 2000);
            return {
                pendingCount: records.length,
                droppedCount: this.droppedCount,
                oldestTimestamp: records.length > 0 ? records[0].captured_at : null,
                newestTimestamp: records.length > 0 ? records[records.length - 1].captured_at : null
            };
        }
    };

    window.FemCareDurableQueue = FemCareDurableQueue;
})(window);
