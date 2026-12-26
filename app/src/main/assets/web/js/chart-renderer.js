// FemCare Live Health Telemetry & Dual-Stream Oscilloscope Engine
// Integrated directly with FemCareBandManager and Central DataEngine

window.LiveHealthManager = {
    animId: null,
    isSyncing: false,
    selectedSummaryRange: '1H',
    ppgBuffer: [],
    gsrBuffer: [],
    frame: 0,
    sparklinesInitialized: false,

    init: function() {
        const BUFFER_SIZE = 240;
        this.ppgBuffer = Array(BUFFER_SIZE).fill(75);
        this.gsrBuffer = Array(BUFFER_SIZE).fill(75);

        this.bindEvents();
    },

    bindEvents: function() {
        document.addEventListener('femcare:dataUpdated', (e) => {
            this.handleDataUpdate(e.detail);
        });

        document.addEventListener('femcare:bandStateChanged', (e) => {
            this.handleBandStateChange(e.detail);
        });

        window.addEventListener('resize', () => {
            this.resizeCanvases();
            this.renderAllSparklines();
        });
    },

    onRouteActivated: function() {
        setTimeout(() => {
            if (window.FemCareBandManager) {
                window.FemCareBandManager.updateConnectionCenterUI();
            }
            this.resizeCanvases();
            this.startStreamLoop();
            this.updateFromEngineState();
            this.renderAllSparklines();
            this.updateSignalSummary();
        }, 50);
    },

    onRouteDeactivated: function() {
        if (this.animId) {
            cancelAnimationFrame(this.animId);
            this.animId = null;
        }
    },

    resizeCanvases: function() {
        const dpr = window.devicePixelRatio || 1;
        const ppg = document.getElementById('ppg-canvas');
        const gsr = document.getElementById('gsr-canvas');

        [ppg, gsr].forEach(c => {
            if (c && c.parentElement) {
                const w = c.parentElement.clientWidth - 48 || 480;
                const h = 150;
                c.width = w * dpr;
                c.height = h * dpr;
                c.style.width = '100%';
                c.style.height = `${h}px`;
            }
        });
    },

    startStreamLoop: function() {
        if (this.animId) return; // Prevent duplicate loops

        const loop = () => {
            const liveSec = document.getElementById('live-health');
            if (!liveSec || !liveSec.classList.contains('active')) {
                this.animId = null;
                return;
            }

            this.drawOscilloscopes();
            this.frame++;
            this.animId = requestAnimationFrame(loop);
        };

        this.animId = requestAnimationFrame(loop);
    },

    drawOscilloscopes: function() {
        const ppgCanvas = document.getElementById('ppg-canvas');
        const gsrCanvas = document.getElementById('gsr-canvas');
        if (!ppgCanvas || !gsrCanvas) return;

        const ppgCtx = ppgCanvas.getContext('2d');
        const gsrCtx = gsrCanvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const w = (ppgCanvas.width || 480) / dpr;
        const h = (ppgCanvas.height || 150) / dpr;

        const bandState = window.FemCareBandManager ? window.FemCareBandManager.state : 'DISCONNECTED';
        const isStreaming = (bandState === 'STREAMING' || bandState === 'CONNECTED');
        const live = window.DataEngine ? window.DataEngine.getCurrentData() : null;

        // 1. Calculate Waveform Buffers
        if (isStreaming && live) {
            const hr = live.hr || 72;
            const gsrVal = live.gsr || 2.4;

            // Physiological PPG Wave with Dicrotic Notch & Respiration Modulation
            const phase = (this.frame * (hr / 60) * 0.14) % (Math.PI * 2);
            let ppgWave = Math.sin(phase) * 38;
            if (phase > Math.PI * 0.65 && phase < Math.PI * 1.35) {
                ppgWave += Math.sin(phase * 2.5) * 14;
            }
            ppgWave += Math.sin(this.frame * 0.02) * 4;

            const ppgY = Math.max(16, Math.min(h - 16, (h / 2) - ppgWave));
            this.ppgBuffer.push(ppgY);

            // EDA / GSR Slow Autonomic Curve
            const gsrBase = (h * 0.62) - ((gsrVal - 1.0) / 4.5) * (h * 0.45);
            const gsrFluct = Math.sin(this.frame * 0.035) * 4.5 + Math.sin(this.frame * 0.08) * 2.2;
            const gsrY = Math.max(16, Math.min(h - 16, gsrBase + gsrFluct));
            this.gsrBuffer.push(gsrY);
        } else {
            // Disconnected baseline drift
            this.ppgBuffer.push(h / 2 + Math.sin(this.frame * 0.01) * 1.5);
            this.gsrBuffer.push(h * 0.7 + Math.sin(this.frame * 0.01) * 1.2);
        }

        this.ppgBuffer.shift();
        this.gsrBuffer.shift();

        // 2. Render Optical PPG Oscilloscope
        ppgCtx.save();
        ppgCtx.scale(dpr, dpr);
        ppgCtx.clearRect(0, 0, w, h);

        // Grid lines
        ppgCtx.strokeStyle = 'rgba(232, 237, 242, 0.7)';
        ppgCtx.lineWidth = 1;
        ppgCtx.beginPath();
        ppgCtx.moveTo(0, h / 2); ppgCtx.lineTo(w, h / 2);
        ppgCtx.moveTo(0, h / 4); ppgCtx.lineTo(w, h / 4);
        ppgCtx.moveTo(0, (h * 3) / 4); ppgCtx.lineTo(w, (h * 3) / 4);
        ppgCtx.stroke();

        // Gradient Fill
        const ppgGrad = ppgCtx.createLinearGradient(0, 0, 0, h);
        ppgGrad.addColorStop(0, isStreaming ? 'rgba(244, 175, 195, 0.35)' : 'rgba(203, 213, 225, 0.15)');
        ppgGrad.addColorStop(1, 'rgba(244, 175, 195, 0.0)');

        ppgCtx.beginPath();
        ppgCtx.moveTo(0, h);
        for (let i = 0; i < this.ppgBuffer.length; i++) {
            const x = (i / (this.ppgBuffer.length - 1)) * w;
            ppgCtx.lineTo(x, this.ppgBuffer[i]);
        }
        ppgCtx.lineTo(w, h);
        ppgCtx.closePath();
        ppgCtx.fillStyle = ppgGrad;
        ppgCtx.fill();

        // Stroke Line
        ppgCtx.beginPath();
        ppgCtx.strokeStyle = isStreaming ? '#C96C89' : '#94A3B8';
        ppgCtx.lineWidth = isStreaming ? 2.6 : 1.8;
        ppgCtx.lineCap = 'round';
        ppgCtx.lineJoin = 'round';
        for (let i = 0; i < this.ppgBuffer.length; i++) {
            const x = (i / (this.ppgBuffer.length - 1)) * w;
            if (i === 0) ppgCtx.moveTo(x, this.ppgBuffer[i]);
            else ppgCtx.lineTo(x, this.ppgBuffer[i]);
        }
        ppgCtx.stroke();

        // Leading Pulsing Marker
        if (isStreaming) {
            const leadX = w;
            const leadY = this.ppgBuffer[this.ppgBuffer.length - 1];
            ppgCtx.beginPath();
            ppgCtx.arc(leadX - 4, leadY, 6, 0, Math.PI * 2);
            ppgCtx.fillStyle = 'rgba(201, 108, 137, 0.3)';
            ppgCtx.fill();

            ppgCtx.beginPath();
            ppgCtx.arc(leadX - 4, leadY, 3.5, 0, Math.PI * 2);
            ppgCtx.fillStyle = '#C96C89';
            ppgCtx.fill();
        } else {
            // Disconnected Overlay message on PPG
            ppgCtx.save();
            ppgCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ppgCtx.fillRect(0, 0, w, h);
            ppgCtx.fillStyle = '#64748B';
            ppgCtx.font = '600 12.5px Inter, sans-serif';
            ppgCtx.textAlign = 'center';
            ppgCtx.fillText('Band Disconnected • No Live PPG Signal', w / 2, h / 2 + 4);
            ppgCtx.restore();
        }
        ppgCtx.restore();

        // 3. Render EDA / GSR Oscilloscope
        gsrCtx.save();
        gsrCtx.scale(dpr, dpr);
        gsrCtx.clearRect(0, 0, w, h);

        // Grid lines
        gsrCtx.strokeStyle = 'rgba(232, 237, 242, 0.7)';
        gsrCtx.lineWidth = 1;
        gsrCtx.beginPath();
        gsrCtx.moveTo(0, h / 2); gsrCtx.lineTo(w, h / 2);
        gsrCtx.moveTo(0, h / 4); gsrCtx.lineTo(w, h / 4);
        gsrCtx.moveTo(0, (h * 3) / 4); gsrCtx.lineTo(w, (h * 3) / 4);
        gsrCtx.stroke();

        // Gradient Fill
        const gsrGrad = gsrCtx.createLinearGradient(0, 0, 0, h);
        gsrGrad.addColorStop(0, isStreaming ? 'rgba(190, 232, 247, 0.45)' : 'rgba(203, 213, 225, 0.15)');
        gsrGrad.addColorStop(1, 'rgba(190, 232, 247, 0.0)');

        gsrCtx.beginPath();
        gsrCtx.moveTo(0, h);
        for (let i = 0; i < this.gsrBuffer.length; i++) {
            const x = (i / (this.gsrBuffer.length - 1)) * w;
            gsrCtx.lineTo(x, this.gsrBuffer[i]);
        }
        gsrCtx.lineTo(w, h);
        gsrCtx.closePath();
        gsrCtx.fillStyle = gsrGrad;
        gsrCtx.fill();

        // Stroke Line
        gsrCtx.beginPath();
        gsrCtx.strokeStyle = isStreaming ? '#4DA7C7' : '#94A3B8';
        gsrCtx.lineWidth = isStreaming ? 2.6 : 1.8;
        gsrCtx.lineCap = 'round';
        gsrCtx.lineJoin = 'round';
        for (let i = 0; i < this.gsrBuffer.length; i++) {
            const x = (i / (this.gsrBuffer.length - 1)) * w;
            if (i === 0) gsrCtx.moveTo(x, this.gsrBuffer[i]);
            else gsrCtx.lineTo(x, this.gsrBuffer[i]);
        }
        gsrCtx.stroke();

        // Leading Pulsing Marker
        if (isStreaming) {
            const leadX = w;
            const leadY = this.gsrBuffer[this.gsrBuffer.length - 1];
            gsrCtx.beginPath();
            gsrCtx.arc(leadX - 4, leadY, 6, 0, Math.PI * 2);
            gsrCtx.fillStyle = 'rgba(77, 167, 199, 0.3)';
            gsrCtx.fill();

            gsrCtx.beginPath();
            gsrCtx.arc(leadX - 4, leadY, 3.5, 0, Math.PI * 2);
            gsrCtx.fillStyle = '#4DA7C7';
            gsrCtx.fill();
        } else {
            // Disconnected Overlay message on GSR
            gsrCtx.save();
            gsrCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            gsrCtx.fillRect(0, 0, w, h);
            gsrCtx.fillStyle = '#64748B';
            gsrCtx.font = '600 12.5px Inter, sans-serif';
            gsrCtx.textAlign = 'center';
            gsrCtx.fillText('Band Disconnected • No Live EDA Stream', w / 2, h / 2 + 4);
            gsrCtx.restore();
        }
        gsrCtx.restore();

    },

    renderSparkline: function(canvasId, dataPoints, color) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || !dataPoints || dataPoints.length < 2) return;

        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth || 220;
        const h = canvas.clientHeight || 36;

        canvas.width = w * dpr;
        canvas.height = h * dpr;

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        const min = Math.min(...dataPoints);
        const max = Math.max(...dataPoints);
        const range = max - min || 1;

        ctx.beginPath();
        ctx.strokeStyle = color || '#C96C89';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 0; i < dataPoints.length; i++) {
            const x = (i / (dataPoints.length - 1)) * (w - 8) + 4;
            const y = h - 6 - ((dataPoints[i] - min) / range) * (h - 12);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Pulsing leading dot
        const lastX = w - 4;
        const lastY = h - 6 - ((dataPoints[dataPoints.length - 1] - min) / range) * (h - 12);
        ctx.beginPath();
        ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
        ctx.fillStyle = color || '#C96C89';
        ctx.fill();

        ctx.restore();
    },

    renderAllSparklines: function() {
        const bufs = window.DataEngine?.state?.buffers;
        if (!bufs) return;

        this.renderSparkline('sparkline-hr', bufs.hr, '#C96C89');
        this.renderSparkline('sparkline-spo2', bufs.spo2, '#4DA7C7');
        this.renderSparkline('sparkline-hrv', bufs.hrv, '#7E22CE');
        this.renderSparkline('sparkline-gsr', bufs.gsr, '#EA580C');
        this.renderSparkline('sparkline-temp', bufs.temp, '#C96C89');
    },

    handleBandStateChange: function(detail) {
        const isStreaming = (detail.state === 'STREAMING' || detail.state === 'CONNECTED');
        const isUnpaired = (detail.state === 'UNPAIRED');

        // Update Top Header status strip
        const hdrBadge = document.getElementById('live-hdr-status-badge');
        const hdrBattery = document.getElementById('live-hdr-battery');
        const hdrSignal = document.getElementById('live-hdr-signal');

        if (hdrBadge) {
            if (isUnpaired) {
                hdrBadge.textContent = '○ No Band Paired';
                hdrBadge.style.background = 'rgba(148, 163, 184, 0.12)';
                hdrBadge.style.color = '#64748B';
            } else if (isStreaming) {
                hdrBadge.textContent = '● Band Connected';
                hdrBadge.style.background = 'var(--blue-soft)';
                hdrBadge.style.color = 'var(--blue-deep)';
            } else {
                hdrBadge.textContent = `○ ${detail.state}`;
                hdrBadge.style.background = 'rgba(245, 158, 11, 0.12)';
                hdrBadge.style.color = '#D97706';
            }
        }

        if (hdrBattery) {
            hdrBattery.textContent = (detail.battery !== null && detail.battery !== undefined) ? `🔋 ${detail.battery}%` : '🔋 Battery: --';
        }


        if (hdrSignal) {
            hdrSignal.textContent = isStreaming ? '● Signal: Good' : '○ Signal: Offline';
            hdrSignal.style.color = isStreaming ? 'var(--status-green)' : '#94A3B8';
        }

        // Oscilloscope Badges
        const ppgBadge = document.getElementById('ppg-stream-badge');
        const gsrBadge = document.getElementById('gsr-stream-badge');
        if (ppgBadge) ppgBadge.textContent = isStreaming ? '● LIVE STREAM' : '● Last Recorded';
        if (gsrBadge) gsrBadge.textContent = isStreaming ? '● LIVE STREAM' : '● Last Recorded';

        // Source Badges
        const sourceLabel = isStreaming ? (detail.adapterMode === 'BLE' ? 'FemCare Band' : 'Developer Simulator') : 'Stored History';
        document.querySelectorAll('#badge-source-hr, #badge-source-spo2, #badge-source-hrv, #badge-source-gsr, #badge-source-temp').forEach(b => {
            b.textContent = sourceLabel;
        });
    },

    handleDataUpdate: function(data) {
        const live = data.live;
        const isStreaming = (data.deviceStatus === 'CONNECTED');
        const history = data.history || [];
        const lastRecord = history.length > 0 ? history[history.length - 1] : live;

        if (isStreaming && live) {
            const hrDisplay = (live.hr !== null && live.hr !== undefined) ? live.hr : '--';
            const spo2Display = (live.spo2 !== null && live.spo2 !== undefined) ? `${live.spo2}%` : '--';
            const hrvDisplay = (live.hrv !== null && live.hrv !== undefined) ? `${live.hrv} ms` : '--';
            const gsrDisplay = (live.gsr !== null && live.gsr !== undefined) ? `${live.gsr} µS` : '--';
            const tempDisplay = (live.temp !== null && live.temp !== undefined) ? `${live.temp} °C` : '--';
            const motionDisplay = live.motion || 'Resting';

            this.setAnimatedValue('live-hr-val', hrDisplay);
            this.setAnimatedValue('live-spo2-val', spo2Display);
            this.setAnimatedValue('live-hrv-val', hrvDisplay);
            this.setAnimatedValue('live-gsr-val', gsrDisplay);
            this.setAnimatedValue('live-temp-val', tempDisplay);
            this.setAnimatedValue('live-motion-val', motionDisplay);

            const ppgHr = document.getElementById('ppg-live-hr');
            if (ppgHr) ppgHr.textContent = (live.hr !== null && live.hr !== undefined) ? `${live.hr} bpm` : '-- bpm';

            const gsrValEl = document.getElementById('gsr-live-val');
            if (gsrValEl) gsrValEl.textContent = (live.gsr !== null && live.gsr !== undefined) ? `${live.gsr} µS` : '-- µS';

            const ageStr = window.FemCareBandManager ? window.FemCareBandManager.getTimeSinceLastSampleText() : 'Live';
            const updatedLabels = document.querySelectorAll('#live-hr-updated, #live-spo2-updated, #live-hrv-updated, #live-gsr-updated, #live-temp-updated');
            updatedLabels.forEach(l => { l.textContent = `Live Telemetry (${ageStr})`; });

            document.querySelectorAll('#badge-source-hr, #badge-source-spo2, #badge-source-hrv, #badge-source-gsr, #badge-source-temp').forEach(b => {
                b.textContent = 'Live Band';
            });

            this.renderAllSparklines();
            this.updateSignalSummary();
        } else if (lastRecord) {
            // Disconnected: show last stored historical record with clear source tag
            const hr = (lastRecord.heart_rate !== null && lastRecord.heart_rate !== undefined) ? lastRecord.heart_rate : (lastRecord.hr !== null && lastRecord.hr !== undefined ? lastRecord.hr : null);
            const spo2 = (lastRecord.spo2 !== null && lastRecord.spo2 !== undefined) ? lastRecord.spo2 : null;
            const hrv = (lastRecord.hrv !== null && lastRecord.hrv !== undefined) ? lastRecord.hrv : null;
            const gsr = (lastRecord.gsr !== null && lastRecord.gsr !== undefined) ? lastRecord.gsr : null;
            const temp = (lastRecord.temperature !== null && lastRecord.temperature !== undefined) ? lastRecord.temperature : (lastRecord.temp !== null && lastRecord.temp !== undefined ? lastRecord.temp : null);

            this.setAnimatedValue('live-hr-val', hr !== null ? `${Math.round(hr)}` : '--');
            this.setAnimatedValue('live-spo2-val', spo2 !== null ? `${spo2.toFixed(1)}%` : '--');
            this.setAnimatedValue('live-hrv-val', hrv !== null ? `${Math.round(hrv)}` : '--');
            this.setAnimatedValue('live-gsr-val', gsr !== null ? (typeof gsr === 'number' ? gsr.toFixed(1) : gsr) : '--');
            this.setAnimatedValue('live-temp-val', temp !== null ? (typeof temp === 'number' ? temp.toFixed(1) : temp) : '--');
            this.setAnimatedValue('live-motion-val', lastRecord.motion || 'Stored Baseline');

            const ppgHr = document.getElementById('ppg-live-hr');
            if (ppgHr) ppgHr.textContent = hr !== null ? `Last: ${Math.round(hr)} bpm` : 'Last: -- bpm';

            const gsrValEl = document.getElementById('gsr-live-val');
            if (gsrValEl) gsrValEl.textContent = gsr !== null ? `Last: ${gsr} µS` : 'Last: -- µS';

            const ts = lastRecord.timestamp || lastRecord.captured_at || lastRecord.created_at;
            let timeAgoText = 'Stored History (Band Offline)';
            if (ts) {
                const ageMs = Date.now() - new Date(ts).getTime();
                const ageMin = Math.floor(ageMs / 60000);
                if (ageMin < 1) timeAgoText = 'Last synced just now';
                else if (ageMin < 60) timeAgoText = `Last synced ${ageMin} min ago`;
                else {
                    const ageHrs = Math.floor(ageMin / 60);
                    timeAgoText = `Last synced ${ageHrs} hr ago (Stale)`;
                }
            }

            const updatedLabels = document.querySelectorAll('#live-hr-updated, #live-spo2-updated, #live-hrv-updated, #live-gsr-updated, #live-temp-updated');
            updatedLabels.forEach(l => { l.textContent = timeAgoText; });

            const srcLabel = lastRecord.source === 'physical_band' ? 'Physical Band (Stored)' : 'Stored History';
            document.querySelectorAll('#badge-source-hr, #badge-source-spo2, #badge-source-hrv, #badge-source-gsr, #badge-source-temp').forEach(b => {
                b.textContent = srcLabel;
            });
        } else {
            // No data in DB and Band Offline
            this.setAnimatedValue('live-hr-val', '--');
            this.setAnimatedValue('live-spo2-val', '--');
            this.setAnimatedValue('live-hrv-val', '--');
            this.setAnimatedValue('live-gsr-val', '--');
            this.setAnimatedValue('live-temp-val', '--');
            this.setAnimatedValue('live-motion-val', 'No Data');

            const updatedLabels = document.querySelectorAll('#live-hr-updated, #live-spo2-updated, #live-hrv-updated, #live-gsr-updated, #live-temp-updated');
            updatedLabels.forEach(l => { l.textContent = 'No Telemetry Recorded'; });

            document.querySelectorAll('#badge-source-hr, #badge-source-spo2, #badge-source-hrv, #badge-source-gsr, #badge-source-temp').forEach(b => {
                b.textContent = 'No Data';
            });
        }
    },


    setAnimatedValue: function(elementId, newVal) {
        const el = document.getElementById(elementId);
        if (!el) return;

        const currentVal = el.textContent.trim();
        if (currentVal === String(newVal)) return;

        el.style.opacity = '0.35';
        el.style.transform = 'translateY(-2px)';
        el.style.transition = 'opacity 0.18s cubic-bezier(0.22, 1, 0.36, 1), transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)';

        setTimeout(() => {
            el.textContent = newVal;
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, 100);
    },

    updateFromEngineState: function() {
        if (!window.DataEngine) return;
        this.handleDataUpdate({
            deviceStatus: window.DataEngine.state.deviceStatus,
            live: window.DataEngine.getCurrentData()
        });
    },

    setSummaryRange: function(range) {
        this.selectedSummaryRange = range;
        document.querySelectorAll('[data-sig-range]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-sig-range') === range);
        });
        this.updateSignalSummary();
    },

    updateSignalSummary: function() {
        const live = window.DataEngine ? window.DataEngine.getCurrentData() : null;
        if (!live) return;

        const hrLatest = document.getElementById('sum-hr-latest');
        const hrAvg = document.getElementById('sum-hr-avg');
        const hrRange = document.getElementById('sum-hr-range');

        const hrvLatest = document.getElementById('sum-hrv-latest');
        const hrvAvg = document.getElementById('sum-hrv-avg');
        const hrvRange = document.getElementById('sum-hrv-range');

        const spo2Latest = document.getElementById('sum-spo2-latest');
        const spo2Avg = document.getElementById('sum-spo2-avg');
        const spo2Range = document.getElementById('sum-spo2-range');

        const tempLatest = document.getElementById('sum-temp-latest');
        const tempAvg = document.getElementById('sum-temp-avg');
        const tempRange = document.getElementById('sum-temp-range');

        const gsrLatest = document.getElementById('sum-gsr-latest');
        const gsrAvg = document.getElementById('sum-gsr-avg');
        const gsrRange = document.getElementById('sum-gsr-range');

        const hrValid = (live.hr !== null && live.hr !== undefined);
        const hrvValid = (live.hrv !== null && live.hrv !== undefined);
        const spo2Valid = (live.spo2 !== null && live.spo2 !== undefined);
        const tempValid = (live.temp !== null && live.temp !== undefined);
        const gsrValid = (live.gsr !== null && live.gsr !== undefined);

        if (hrLatest) hrLatest.textContent = hrValid ? live.hr : '--';
        if (hrAvg) hrAvg.textContent = hrValid ? `${live.hr} bpm` : '-- bpm';
        if (hrRange) hrRange.textContent = hrValid ? `${Math.max(40, live.hr - 5)}–${Math.min(200, live.hr + 5)} bpm` : '-- bpm';

        if (hrvLatest) hrvLatest.textContent = hrvValid ? live.hrv : '--';
        if (hrvAvg) hrvAvg.textContent = hrvValid ? `${live.hrv} ms` : '-- ms';
        if (hrvRange) hrvRange.textContent = hrvValid ? `${Math.max(5, live.hrv - 5)}–${live.hrv + 5} ms` : '-- ms';

        if (spo2Latest) spo2Latest.textContent = spo2Valid ? live.spo2 : '--';
        if (spo2Avg) spo2Avg.textContent = spo2Valid ? `${live.spo2}%` : '--%';
        if (spo2Range) spo2Range.textContent = spo2Valid ? `95–100%` : '--%';

        if (tempLatest) tempLatest.textContent = tempValid ? live.temp : '--';
        if (tempAvg) tempAvg.textContent = tempValid ? `${live.temp}°C` : '--°C';
        if (tempRange) tempRange.textContent = tempValid ? `35.5–37.5°C` : '--°C';

        if (gsrLatest) gsrLatest.textContent = gsrValid ? live.gsr : '--';
        if (gsrAvg) gsrAvg.textContent = gsrValid ? `${live.gsr} µS` : '-- µS';
        if (gsrRange) gsrRange.textContent = gsrValid ? `${(live.gsr * 0.9).toFixed(1)}–${(live.gsr * 1.1).toFixed(1)} µS` : '-- µS';
    }
};

window.initChartRenderer = () => {
    window.LiveHealthManager.init();
};

document.addEventListener('DOMContentLoaded', () => {
    window.LiveHealthManager.init();
});
