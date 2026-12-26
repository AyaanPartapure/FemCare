// FemCare Health Trends & Longitudinal Analytics Engine (Multi-Sensor Telemetry + Baseline Calibration)

window.HealthTrendsManager = {
    selectedMetric: 'heart_rate',
    selectedRange: '30D', // 'LIVE', '7D', '30D', '3M', '6M'
    compareWithPrevious: false,
    currentData: null,
    previousPeriodData: null,
    livePointsBuffer: [],
    isLoading: false,
    hoverIndex: -1,
    lastLiveTimestamp: null,
    renderedPoints: [],
    resizeObserver: null,

    // Metric Configurations & Tailored Palette
    metricsConfig: {
        heart_rate: {
            label: 'Resting Heart Rate',
            shortLabel: 'Heart Rate',
            unit: 'bpm',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`,
            lineColor: '#C96C89', // Baby Pink / Rose Deep
            fillColor: 'rgba(244, 175, 195, 0.28)',
            softPillBg: 'var(--pink-soft)',
            baseline: { min: 60, max: 74, text: '60–74 bpm' },
            source: 'Live FemCare Band (PPG Optical)'
        },
        stress: {
            label: 'Autonomic EDA / GSR Stress',
            shortLabel: 'Stress (GSR)',
            unit: 'µS',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
            lineColor: '#EA580C', // Soft Coral
            fillColor: 'rgba(249, 115, 22, 0.22)',
            softPillBg: 'rgba(249, 115, 22, 0.12)',
            baseline: { min: 1.5, max: 3.5, text: '1.5–3.5 µS' },
            source: 'Live FemCare Band (Galvanic Skin Response)'
        },
        sleep: {
            label: 'Sleep Duration & Architecture',
            shortLabel: 'Sleep',
            unit: 'hrs',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`,
            lineColor: '#4DA7C7', // Ice Blue / Deep Ice
            fillColor: 'rgba(190, 232, 247, 0.35)',
            softPillBg: 'var(--blue-soft)',
            baseline: { min: 7.0, max: 8.5, text: '7.0–8.5 hrs' },
            source: 'Historical Wearable Sleep Algorithm'
        },
        activity: {
            label: 'Active Movement Minutes',
            shortLabel: 'Activity',
            unit: 'min',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
            lineColor: '#0D9488', // Deep Ice Blue / Teal
            fillColor: 'rgba(20, 184, 166, 0.25)',
            softPillBg: 'rgba(20, 184, 166, 0.12)',
            baseline: { min: 30, max: 60, text: '30–60 min' },
            source: '3-Axis Accelerometer Telemetry'
        },
        hrv: {
            label: 'Heart Rate Variability (rMSSD)',
            shortLabel: 'HRV',
            unit: 'ms',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
            lineColor: '#8B5CF6', // Lavender / Purple
            fillColor: 'rgba(139, 92, 246, 0.22)',
            softPillBg: 'rgba(139, 92, 246, 0.12)',
            baseline: { min: 55, max: 78, text: '55–78 ms' },
            source: 'Continuous PPG Peak-to-Peak Analysis'
        },
        temperature: {
            label: 'Skin & Basal Body Temperature',
            shortLabel: 'Temperature',
            unit: '°C',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"></path></svg>`,
            lineColor: '#E11D48', // Warm Rose / Coral
            fillColor: 'rgba(225, 29, 72, 0.22)',
            softPillBg: 'rgba(225, 29, 72, 0.12)',
            baseline: { min: 36.3, max: 36.9, text: '36.3–36.9 °C' },
            source: 'High-Precision Skin Temperature Sensor'
        },
        weight: {
            label: 'Body Weight Tracking',
            shortLabel: 'Weight',
            unit: 'kg',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="12" y1="8" x2="12" y2="12"></line></svg>`,
            lineColor: '#64748B', // Muted Slate / Plum
            fillColor: 'rgba(100, 116, 139, 0.22)',
            softPillBg: 'rgba(100, 116, 139, 0.12)',
            baseline: { min: 57.0, max: 59.5, text: '57.0–59.5 kg' },
            source: 'User Logged Health History'
        },
        cycle_length: {
            label: 'Menstrual Cycle Regularity',
            shortLabel: 'Cycle Length',
            unit: 'days',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="8"></circle><line x1="12" y1="2" x2="12" y2="4"></line></svg>`,
            lineColor: '#DB2777', // Soft Pink-Lilac
            fillColor: 'rgba(219, 39, 119, 0.22)',
            softPillBg: 'rgba(219, 39, 119, 0.12)',
            baseline: { min: 26, max: 32, text: '26–32 days' },
            source: 'FemCare Cycle Forecasting Engine'
        }
    },

    timeRanges: [
        { id: 'LIVE', label: '● LIVE', isLive: true },
        { id: '7D', label: '7D', days: 7 },
        { id: '30D', label: '30D', days: 30 },
        { id: '3M', label: '3M', days: 90 },
        { id: '6M', label: '6M', days: 180 }
    ],

    init: function() {
        this.renderShell();
        this.bindLiveEvents();
        this.bindWindowEvents();
    },

    onRouteActivated: function() {
        this.renderShell();
        if (this.selectedRange === 'LIVE') {
            this.startLiveMode();
        } else {
            this.fetchAndRender();
        }
        // Force a layout-synced draw after section transition starts
        setTimeout(() => this.drawChart(), 60);
        setTimeout(() => this.drawChart(), 180);
    },

    bindWindowEvents: function() {
        window.addEventListener('resize', () => {
            if (this.currentData) this.drawChart();
        });
    },

    bindLiveEvents: function() {
        document.addEventListener('femcare:dataUpdated', (e) => {
            const data = e.detail;
            this.handleLiveTelemetry(data);
        });
    },

    handleLiveTelemetry: function(data) {
        if (!data) return;
        const isConnected = data.deviceStatus === 'CONNECTED';
        const isLive = data.mode === 'LIVE';

        this.updateLiveIndicator(isConnected, isLive);

        if (this.selectedRange === 'LIVE' && isLive && data.live) {
            let liveVal = null;
            if (this.selectedMetric === 'heart_rate') liveVal = data.live.hr;
            else if (this.selectedMetric === 'stress') liveVal = data.live.gsr;
            else if (this.selectedMetric === 'hrv') liveVal = data.live.hrv;
            else if (this.selectedMetric === 'temperature') liveVal = data.live.temp;

            if (liveVal !== null && liveVal !== undefined) {
                const now = new Date();
                const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                
                this.livePointsBuffer.push({
                    value: typeof liveVal === 'number' ? liveVal : parseFloat(liveVal),
                    timestamp: now.toISOString(),
                    label: timeLabel
                });

                if (this.livePointsBuffer.length > 25) {
                    this.livePointsBuffer.shift();
                }

                this.lastLiveTimestamp = now;
                this.renderLiveChart();
            }
        }
    },

    renderShell: function() {
        const container = document.getElementById('health-trends');
        if (!container) return;

        // Prevent destructive re-render if elements already exist
        const existingWrapper = document.getElementById('trend-canvas-wrapper');
        if (existingWrapper && container.querySelector('.trends-main-chart-card')) {
            this.setupObserver();
            return;
        }

        let metricTabsHtml = Object.keys(this.metricsConfig).map(key => {
            const m = this.metricsConfig[key];
            const isActive = key === this.selectedMetric;
            return `
                <button class="trend-metric-btn ${isActive ? 'active' : ''}" 
                        data-metric="${key}" 
                        onclick="window.HealthTrendsManager.selectMetric('${key}')">
                    <span class="m-icon">${m.icon}</span> ${m.shortLabel}
                </button>
            `;
        }).join('');

        let timeRangeHtml = this.timeRanges.map(t => {
            const isActive = t.id === this.selectedRange;
            return `
                <button class="time-range-btn ${isActive ? 'active' : ''} ${t.isLive ? 'live-range-btn' : ''}" 
                        data-range="${t.id}" 
                        onclick="window.HealthTrendsManager.selectTimeRange('${t.id}')">
                    ${t.label}
                </button>
            `;
        }).join('');

        container.innerHTML = `
            <div class="page-header flex-between mb-3" style="align-items: flex-end; flex-wrap: wrap; gap: 16px;">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
                        </span>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">Health Trends & Longitudinal Analytics</h2>
                    </div>
                    <p class="text-sm text-secondary" style="max-width: 680px;">
                        Multi-sensor biometrics plotted across time against your personalized physiological baseline.
                    </p>
                </div>
                <div class="flex-gap" style="align-items: center;">
                    <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--text-secondary); cursor: pointer; user-select: none;">
                        <input type="checkbox" id="compare-period-toggle" onchange="window.HealthTrendsManager.toggleComparison(this.checked)" style="cursor: pointer;">
                        <span>Compare Previous Period</span>
                    </label>
                    <div class="time-range-segmented-control">
                        ${timeRangeHtml}
                    </div>
                </div>
            </div>

            <!-- Metric Selector Tabs -->
            <div class="trend-tabs-scroll-container mb-4">
                <div class="trend-tabs-bar">
                    ${metricTabsHtml}
                </div>
            </div>

            <!-- Current Value Hero Card & Chart Panel -->
            <div class="card-panel trends-main-chart-card mb-4" style="position: relative; padding: 26px 24px; border-radius: 24px;">
                
                <!-- Metric Header & Live Value Display -->
                <div class="flex-between mb-3" style="align-items: flex-start; flex-wrap: wrap; gap: 16px;">
                    <div>
                        <div class="flex-gap" style="align-items: center; margin-bottom: 4px;">
                            <span id="trend-metric-icon-badge" style="display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">
                                ${this.metricsConfig[this.selectedMetric].icon}
                            </span>
                            <h3 id="trend-active-metric-title" style="font-size: 22px; font-weight: 800; color: var(--text-main); letter-spacing: -0.3px;">
                                ${this.metricsConfig[this.selectedMetric].label}
                            </h3>
                            <span id="trend-live-status-badge" class="data-badge" style="background: var(--blue-soft); color: var(--blue-deep); border: 1px solid var(--blue-primary); font-weight: 700; font-size: 11px;">
                                📊 HISTORICAL ARCHIVE
                            </span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 12px; font-size: 12.5px; color: var(--text-secondary); flex-wrap: wrap;">
                            <span id="trend-source-label">Source: ${this.metricsConfig[this.selectedMetric].source}</span>
                            <span>•</span>
                            <span id="trend-baseline-range-label" style="font-weight: 600; color: var(--text-main);">
                                Baseline Range: ${this.metricsConfig[this.selectedMetric].baseline.text}
                            </span>
                        </div>
                    </div>

                    <!-- Prominent Current Reading -->
                    <div style="text-align: right;">
                        <span class="text-xs text-muted font-weight-700" style="text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 2px;">CURRENT VALUE</span>
                        <div class="flex-gap" style="align-items: baseline; justify-content: flex-end;">
                            <span id="trend-current-hero-val" style="font-size: 36px; font-weight: 800; color: var(--text-main); line-height: 1;">--</span>
                            <span id="trend-current-hero-unit" style="font-size: 16px; font-weight: 700; color: var(--text-secondary);">${this.metricsConfig[this.selectedMetric].unit}</span>
                        </div>
                        <div id="trend-baseline-diff-hero" style="font-size: 12px; font-weight: 600; color: var(--status-green); margin-top: 3px;">
                            Within typical baseline
                        </div>
                    </div>
                </div>

                <!-- Canvas & Tooltip Container (Compact 320px) -->
                <div id="trend-canvas-wrapper" style="position: relative; width: 100%; height: 320px; min-height: 280px; margin: 16px 0; background: var(--bg-main); border-radius: 16px; border: 1px solid var(--border-color); overflow: hidden;">
                    <canvas id="trend-analytics-canvas" style="width: 100%; height: 100%; display: block;"></canvas>
                    <div id="trend-hover-tooltip" class="trend-tooltip hidden"></div>
                    <div id="trend-chart-empty-state" class="hidden" style="position: absolute; inset: 0; display: none; flex-direction: column; align-items: center; justify-content: center; background: rgba(255,255,255,0.92); z-index: 5;">
                        <div style="width: 48px; height: 48px; border-radius: 14px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                        </div>
                        <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin-bottom: 4px;">No trend data available yet</h4>
                        <p class="text-sm text-secondary mb-3" style="max-width: 320px; text-align: center;">Sync your FemCare Band to stream live telemetry and record your health patterns.</p>
                        <button class="btn btn-primary btn-sm" onclick="window.syncBand()">Sync Band Now</button>
                    </div>
                </div>

                <!-- Chart Legend & Interpretation Row -->
                <div class="flex-between flex-wrap" style="padding-top: 14px; border-top: 1px solid var(--border-color); font-size: 12.5px; gap: 12px;">
                    <div class="flex-gap" style="align-items: center;">
                        <span style="display: inline-flex; align-items: center; gap: 6px;">
                            <span style="width: 12px; height: 3.5px; border-radius: 2px; background: ${this.metricsConfig[this.selectedMetric].lineColor};"></span>
                            <strong>Current Trend</strong>
                        </span>
                        <span style="display: inline-flex; align-items: center; gap: 6px;">
                            <span style="width: 12px; height: 8px; border-radius: 2px; background: rgba(67, 157, 189, 0.15); border: 1px dashed rgba(67, 157, 189, 0.4);"></span>
                            <span>Baseline Band</span>
                        </span>
                        <span id="legend-previous-period" style="display: none; align-items: center; gap: 6px;">
                            <span style="width: 12px; height: 0; border-top: 2px dashed #98A2B3;"></span>
                            <span>Previous Period</span>
                        </span>
                    </div>
                    <div id="trend-data-updated-time" style="color: var(--text-muted); font-size: 12px;">
                        Updated just now
                    </div>
                </div>
            </div>

            <!-- Summary Metrics Cards Grid -->
            <div class="trend-summary-stats-grid mb-4">
                <div class="trend-stat-box">
                    <span class="stat-label">Current Reading</span>
                    <div class="stat-value-row">
                        <span id="stat-current-val" class="stat-number">--</span>
                        <span id="stat-current-unit" class="stat-unit">${this.metricsConfig[this.selectedMetric].unit}</span>
                    </div>
                    <span id="stat-current-sub" class="text-xs text-muted mt-1">Live Telemetry</span>
                </div>
                <div class="trend-stat-box">
                    <span class="stat-label">Period Average</span>
                    <div class="stat-value-row">
                        <span id="stat-avg-val" class="stat-number">--</span>
                        <span id="stat-avg-unit" class="stat-unit">${this.metricsConfig[this.selectedMetric].unit}</span>
                    </div>
                    <span id="stat-avg-sub" class="text-xs text-muted mt-1">Across Selected Range</span>
                </div>
                <div class="trend-stat-box">
                    <span class="stat-label">Period Change</span>
                    <div class="stat-value-row">
                        <span id="stat-change-val" class="stat-number">--</span>
                    </div>
                    <span id="stat-change-sub" class="text-xs text-muted mt-1">vs Prior Period</span>
                </div>
                <div class="trend-stat-box">
                    <span class="stat-label">Peak (Highest / Lowest)</span>
                    <div class="stat-value-row">
                        <span id="stat-highest-val" class="stat-number" style="font-size: 18px;">--</span>
                        <span class="text-muted" style="margin: 0 4px;">/</span>
                        <span id="stat-lowest-val" class="stat-number" style="font-size: 18px;">--</span>
                        <span class="stat-unit" style="margin-left: 4px;">${this.metricsConfig[this.selectedMetric].unit}</span>
                    </div>
                    <span class="text-xs text-muted mt-1">Observed Window Extremes</span>
                </div>
            </div>

            <!-- Clinical Observation Panel -->
            <div class="card-panel" style="background: var(--bg-card); border-left: 4px solid var(--blue-primary); padding: 20px 24px;">
                <div class="flex-gap mb-1" style="align-items: center;">
                    <strong style="font-size: 14px; color: var(--text-main);">Clinical Observation & Trend Direction:</strong>
                    <span id="trend-direction-badge" class="tag-btn active" style="padding: 2px 8px; font-size: 11px;">Stable Pattern</span>
                </div>
                <p id="trend-interpretation-text" class="text-sm text-secondary" style="line-height: 1.6; margin-top: 4px;">
                    Loading longitudinal baseline analysis...
                </p>
            </div>
        `;

        this.setupCanvasEvents();
        this.setupObserver();
    },

    setupObserver: function() {
        const wrapper = document.getElementById('trend-canvas-wrapper');
        if (!wrapper) return;

        if (window.ResizeObserver) {
            if (this.resizeObserver) this.resizeObserver.disconnect();
            this.resizeObserver = new ResizeObserver((entries) => {
                for (let entry of entries) {
                    if (entry.contentRect.width > 20 && this.currentData) {
                        this.drawChart();
                    }
                }
            });
            this.resizeObserver.observe(wrapper);
        }
    },

    updateLiveIndicator: function(isConnected, isLive) {
        const badge = document.getElementById('trend-live-status-badge');
        if (!badge) return;

        const connected = isConnected || (window.DataEngine && window.DataEngine.state.deviceStatus === 'CONNECTED') || (this.currentData && this.currentData.is_connected);

        if (this.selectedRange === 'LIVE') {
            if (connected) {
                badge.innerHTML = `<span class="status-dot-pulse" style="width: 7px; height: 7px; background: var(--status-green);"></span> LIVE STREAMING • BAND CONNECTED`;
                badge.style.background = 'rgba(16, 185, 129, 0.12)';
                badge.style.borderColor = 'rgba(16, 185, 129, 0.35)';
                badge.style.color = '#059669';
            } else {
                badge.innerHTML = `<span>○</span> LIVE PAUSED (BAND OFFLINE)`;
                badge.style.background = 'var(--pink-soft)';
                badge.style.borderColor = 'var(--pink-primary)';
                badge.style.color = 'var(--pink-deep)';
            }
        } else {
            if (connected) {
                badge.innerHTML = `<span class="status-dot-pulse" style="width: 7px; height: 7px; background: var(--status-green);"></span> BAND CONNECTED • DATA RECEIVED`;
                badge.style.background = 'rgba(16, 185, 129, 0.12)';
                badge.style.borderColor = 'rgba(16, 185, 129, 0.35)';
                badge.style.color = '#059669';
            } else {
                badge.innerHTML = `<span>📊</span> HISTORICAL ARCHIVE`;
                badge.style.background = 'var(--bg-main)';
                badge.style.borderColor = 'var(--border-color)';
                badge.style.color = 'var(--text-secondary)';
            }
        }
    },

    selectMetric: function(metricId) {
        if (!this.metricsConfig[metricId]) return;
        this.selectedMetric = metricId;
        this.hoverIndex = -1;
        this.livePointsBuffer = [];

        // Update buttons
        document.querySelectorAll('.trend-metric-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-metric') === metricId);
        });

        const cfg = this.metricsConfig[metricId];
        const titleEl = document.getElementById('trend-active-metric-title');
        const iconBadge = document.getElementById('trend-metric-icon-badge');
        const sourceLabel = document.getElementById('trend-source-label');
        const baselineLabel = document.getElementById('trend-baseline-range-label');
        const heroUnit = document.getElementById('trend-current-hero-unit');
        const statUnit = document.getElementById('stat-current-unit');
        const statAvgUnit = document.getElementById('stat-avg-unit');

        if (titleEl) titleEl.textContent = cfg.label;
        if (iconBadge) {
            iconBadge.innerHTML = cfg.icon;
            iconBadge.style.background = cfg.softPillBg;
            iconBadge.style.color = cfg.lineColor;
        }
        if (sourceLabel) sourceLabel.textContent = `Source: ${cfg.source}`;
        if (baselineLabel) baselineLabel.textContent = `Baseline Range: ${cfg.baseline.text}`;
        if (heroUnit) heroUnit.textContent = cfg.unit;
        if (statUnit) statUnit.textContent = cfg.unit;
        if (statAvgUnit) statAvgUnit.textContent = cfg.unit;

        if (this.selectedRange === 'LIVE') {
            this.startLiveMode();
        } else {
            this.fetchAndRender();
        }
    },

    selectTimeRange: function(rangeId) {
        this.selectedRange = rangeId;
        this.hoverIndex = -1;

        document.querySelectorAll('.time-range-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-range') === rangeId);
        });

        if (rangeId === 'LIVE') {
            this.startLiveMode();
        } else {
            this.stopLiveMode();
            this.fetchAndRender();
        }
    },

    toggleComparison: function(checked) {
        this.compareWithPrevious = checked;
        const legendPrev = document.getElementById('legend-previous-period');
        if (legendPrev) legendPrev.style.display = checked ? 'inline-flex' : 'none';
        this.drawChart();
    },

    startLiveMode: function() {
        this.livePointsBuffer = [];
        this.updateLiveIndicator(true, true);
        
        const currentVal = this.getLatestValFromState();
        if (currentVal !== null && currentVal !== undefined) {
            const now = new Date();
            this.livePointsBuffer.push({
                value: typeof currentVal === 'number' ? currentVal : parseFloat(currentVal),
                timestamp: now.toISOString(),
                label: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
            });
            this.renderLiveChart();
        } else {
            this.showEmptyState();
        }
    },

    stopLiveMode: function() {
        this.livePointsBuffer = [];
    },

    getLatestValFromState: function() {
        if (window.FemCareState && window.FemCareState.latestReadings) {
            const lr = window.FemCareState.latestReadings;
            if (this.selectedMetric === 'heart_rate') return lr.hr ?? null;
            if (this.selectedMetric === 'stress') return lr.gsr ?? null;
            if (this.selectedMetric === 'hrv') return lr.hrv ?? null;
            if (this.selectedMetric === 'temperature') return lr.temp ?? null;
        }
        return null;
    },

    showEmptyState: function() {
        const emptyState = document.getElementById('trend-chart-empty-state');
        if (emptyState) {
            emptyState.classList.remove('hidden');
            emptyState.style.display = 'flex';
        }
        
        const currentHeroVal = document.getElementById('trend-current-hero-val');
        const statCurrentVal = document.getElementById('stat-current-val');
        const statAvgVal = document.getElementById('stat-avg-val');
        const statHighestVal = document.getElementById('stat-highest-val');
        const statLowestVal = document.getElementById('stat-lowest-val');
        const baselineDiffHero = document.getElementById('trend-baseline-diff-hero');
        const interpretationText = document.getElementById('trend-interpretation-text');

        if (currentHeroVal) currentHeroVal.textContent = '--';
        if (statCurrentVal) statCurrentVal.textContent = '--';
        if (statAvgVal) statAvgVal.textContent = '--';
        if (statHighestVal) statHighestVal.textContent = '--';
        if (statLowestVal) statLowestVal.textContent = '--';
        if (baselineDiffHero) baselineDiffHero.innerHTML = '<span style="color: var(--text-muted);">No baseline calculated</span>';
        if (interpretationText) interpretationText.textContent = 'Not enough history to calculate your personal baseline yet.';
        
        // Clear canvas
        const canvas = document.getElementById('trend-analytics-canvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    },

    fetchAndRender: async function() {
        this.isLoading = true;
        this.showLoading();

        let days = 30;
        const matched = this.timeRanges.find(r => r.id === this.selectedRange);
        if (matched && matched.days) days = matched.days;

        try {
            const [trendRes, baselineRes] = await Promise.allSettled([
                window.ApiClient.get(`/trends/${this.selectedMetric}`, { days }),
                window.ApiClient.get(`/wearable/baseline`, { metric: this.selectedMetric })
            ]);

            const data = trendRes.status === 'fulfilled' ? trendRes.value : null;
            const baselineData = baselineRes.status === 'fulfilled' ? baselineRes.value : null;

            this.currentData = data;
            this.previousPeriodData = null;

            if (!data || !data.values || data.values.length === 0) {
                this.showEmptyState();
            } else {
                this.updateSummaryUI(data, null, baselineData);
                this.updateLiveIndicator(data && data.is_connected, false);
                this.drawChart();
            }
        } catch (err) {
            console.error('[HealthTrends] Failed to fetch trends:', err);
            this.showError();
        } finally {
            this.isLoading = false;
        }
    },

    renderLiveChart: function() {
        if (this.livePointsBuffer.length === 0) {
            this.showEmptyState();
            return;
        }

        const vals = this.livePointsBuffer.map(p => p.value);
        const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10;
        const max = Math.round(Math.max(...vals) * 10) / 10;
        const min = Math.round(Math.min(...vals) * 10) / 10;
        const latest = vals[vals.length - 1];

        const cfg = this.metricsConfig[this.selectedMetric];
        const liveData = {
            metric: this.selectedMetric,
            label: cfg.label,
            unit: cfg.unit,
            points: this.livePointsBuffer,
            values: vals,
            timestamps: this.livePointsBuffer.map(p => p.timestamp),
            average: avg,
            highest: max,
            lowest: min,
            change: 0.0,
            interpretation: `Continuous telemetry streamed from FemCare Band. Baseline variance is within normal physiological limits.`
        };

        this.currentData = liveData;
        this.updateSummaryUI(liveData, latest);
        this.drawChart();
    },

    showLoading: function() {
        const title = document.getElementById('trend-active-metric-title');
        if (title) title.style.opacity = '0.7';
    },

    showError: function() {
        this.showEmptyState();
    },

    updateSummaryUI: function(data, liveCurrentVal = null, baselineData = null) {
        if (!data || !data.values || data.values.length === 0) {
            this.showEmptyState();
            return;
        }

        const emptyState = document.getElementById('trend-chart-empty-state');
        if (emptyState) {
            emptyState.classList.add('hidden');
            emptyState.style.display = 'none';
        }

        const currentHeroVal = document.getElementById('trend-current-hero-val');
        const currentHeroUnit = document.getElementById('trend-current-hero-unit');
        const baselineDiffHero = document.getElementById('trend-baseline-diff-hero');
        const directionBadge = document.getElementById('trend-direction-badge');
        const interpretationText = document.getElementById('trend-interpretation-text');

        const statCurrentVal = document.getElementById('stat-current-val');
        const statAvgVal = document.getElementById('stat-avg-val');
        const statChangeVal = document.getElementById('stat-change-val');
        const statHighestVal = document.getElementById('stat-highest-val');
        const statLowestVal = document.getElementById('stat-lowest-val');
        const updatedTimeEl = document.getElementById('trend-data-updated-time');

        const currentVal = liveCurrentVal !== null ? liveCurrentVal : (data.values && data.values.length > 0 ? data.values[data.values.length - 1] : data.average);
        const formattedCurrent = (data.metric === 'temperature' || data.metric === 'stress') ? (typeof currentVal === 'number' ? currentVal.toFixed(1) : currentVal) : (typeof currentVal === 'number' ? Math.round(currentVal) : '--');

        if (currentHeroVal) currentHeroVal.textContent = formattedCurrent;
        if (currentHeroUnit) currentHeroUnit.textContent = data.unit || '';
        if (statCurrentVal) statCurrentVal.textContent = formattedCurrent;

        if (statAvgVal) statAvgVal.textContent = data.average ?? '--';
        if (statHighestVal) statHighestVal.textContent = data.highest ?? (data.max ?? '--');
        if (statLowestVal) statLowestVal.textContent = data.lowest ?? (data.min ?? '--');

        // Personal Baseline Integration
        const metricBaseline = baselineData && baselineData.baseline ? baselineData.baseline : null;
        if (metricBaseline && metricBaseline.baseline !== undefined) {
            const baseVal = metricBaseline.baseline;
            const pctChg = metricBaseline.percent_change;
            const dir = metricBaseline.direction;
            
            if (baselineDiffHero) {
                if (dir === 'similar') {
                    baselineDiffHero.innerHTML = `<span style="color: var(--status-green);">✓ Consistent with 7-day baseline (${baseVal} ${data.unit})</span>`;
                } else if (dir === 'above') {
                    baselineDiffHero.innerHTML = `<span style="color: var(--blue-deep);">↑ +${pctChg}% vs 7-day baseline (${baseVal} ${data.unit})</span>`;
                } else {
                    baselineDiffHero.innerHTML = `<span style="color: var(--pink-deep);">↓ ${pctChg}% vs 7-day baseline (${baseVal} ${data.unit})</span>`;
                }
            }
        } else {
            const diff = Math.round(((currentVal || 0) - (data.average || 0)) * 10) / 10;
            if (baselineDiffHero) {
                if (Math.abs(diff) <= 0.8) {
                    baselineDiffHero.innerHTML = `<span style="color: var(--status-green);">✓ Within typical baseline</span>`;
                } else if (diff > 0) {
                    baselineDiffHero.innerHTML = `<span style="color: var(--blue-deep);">+${diff} ${data.unit} vs period average</span>`;
                } else {
                    baselineDiffHero.innerHTML = `<span style="color: var(--pink-deep);">${diff} ${data.unit} vs period average</span>`;
                }
            }
        }

        if (statChangeVal) {
            const ch = data.change || 0.0;
            if (ch > 0) {
                statChangeVal.innerHTML = `<span style="color: var(--blue-deep); font-weight: 800;">↑ +${ch} ${data.unit}</span>`;
            } else if (ch < 0) {
                statChangeVal.innerHTML = `<span style="color: var(--pink-deep); font-weight: 800;">↓ ${ch} ${data.unit}</span>`;
            } else {
                statChangeVal.innerHTML = `<span style="color: var(--text-secondary); font-weight: 800;">→ 0.0 ${data.unit}</span>`;
            }
        }

        if (directionBadge) {
            if (Math.abs(data.change || 0) < 2) {
                directionBadge.textContent = 'Stable Rhythm';
                directionBadge.style.background = 'var(--blue-soft)';
                directionBadge.style.color = 'var(--blue-deep)';
            } else if ((data.change || 0) > 0) {

                directionBadge.textContent = 'Active Trend';
                directionBadge.style.background = 'var(--pink-soft)';
                directionBadge.style.color = 'var(--pink-deep)';
            } else {
                directionBadge.textContent = 'Calibrated Baseline';
                directionBadge.style.background = 'var(--blue-soft)';
                directionBadge.style.color = 'var(--blue-deep)';
            }
        }

        if (interpretationText) {
            let interp = data.interpretation || 'Continuous multi-sensor biometric trend within normal range.';
            if (data.trend_status === 'stable' || interp.includes('stable')) {
                interp = 'Stable compared with your recent baseline';
            } else if (data.trend_status === 'higher' || interp.includes('higher')) {
                interp = 'Slightly higher than your recent readings';
            } else if (data.trend_status === 'lower' || interp.includes('lower')) {
                interp = 'Slightly lower than your recent readings';
            }
            interpretationText.textContent = interp;
        }
        if (updatedTimeEl) {
            const d = new Date();
            updatedTimeEl.textContent = `Updated ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        }
    },

    drawChart: function() {
        const data = this.currentData;
        const wrapper = document.getElementById('trend-canvas-wrapper');
        const canvas = document.getElementById('trend-analytics-canvas');
        if (!wrapper || !canvas || !data || !data.points || data.points.length === 0) return;

        const emptyState = document.getElementById('trend-chart-empty-state');
        if (emptyState) {
            emptyState.classList.add('hidden');
            emptyState.style.display = 'none';
        }

        const rect = wrapper.getBoundingClientRect();
        let width = Math.floor(rect.width || wrapper.clientWidth || 600);
        let height = Math.floor(rect.height || wrapper.clientHeight || 320);

        if (width < 20 || height < 20) {
            // Container not yet laid out; schedule retry
            requestAnimationFrame(() => this.drawChart());
            return;
        }

        const dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, width, height);

        const padding = { top: 28, right: 36, bottom: 40, left: 56 };
        const chartW = width - padding.left - padding.right;
        const chartH = height - padding.top - padding.bottom;

        const values = data.values;
        const cfg = this.metricsConfig[this.selectedMetric];

        let minVal = Math.min(...values);
        let maxVal = Math.max(...values);

        if (cfg && cfg.baseline) {
            minVal = Math.min(minVal, cfg.baseline.min);
            maxVal = Math.max(maxVal, cfg.baseline.max);
        }

        const span = (maxVal - minVal) || 1;
        minVal = Math.floor(minVal - span * 0.15);
        maxVal = Math.ceil(maxVal + span * 0.15);
        if (minVal < 0 && data.metric !== 'change') minVal = 0;

        // 1. Draw Baseline Shaded Area (Translucent Band)
        if (cfg && cfg.baseline) {
            const bTopY = padding.top + chartH - ((cfg.baseline.max - minVal) / (maxVal - minVal)) * chartH;
            const bBottomY = padding.top + chartH - ((cfg.baseline.min - minVal) / (maxVal - minVal)) * chartH;
            const bHeight = Math.max(4, bBottomY - bTopY);

            ctx.fillStyle = 'rgba(190, 232, 247, 0.22)';
            ctx.fillRect(padding.left, bTopY, chartW, bHeight);

            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(77, 167, 199, 0.45)';
            ctx.lineWidth = 1;
            
            ctx.beginPath();
            ctx.moveTo(padding.left, bTopY);
            ctx.lineTo(width - padding.right, bTopY);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(padding.left, bBottomY);
            ctx.lineTo(width - padding.right, bBottomY);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // 2. Horizontal Grid Lines & Y-Axis Scale
        const gridSteps = 4;
        ctx.strokeStyle = 'rgba(232, 237, 242, 0.85)';
        ctx.lineWidth = 1;
        ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif';
        ctx.fillStyle = '#8A91A7';
        ctx.textAlign = 'right';

        for (let i = 0; i <= gridSteps; i++) {
            const yVal = minVal + ((maxVal - minVal) * (gridSteps - i)) / gridSteps;
            const yPos = padding.top + (i * chartH) / gridSteps;

            ctx.beginPath();
            ctx.moveTo(padding.left, yPos);
            ctx.lineTo(width - padding.right, yPos);
            ctx.stroke();

            const labelStr = (data.metric === 'temperature' || data.metric === 'stress') ? yVal.toFixed(1) : Math.round(yVal);
            ctx.fillText(`${labelStr} ${data.unit}`, padding.left - 10, yPos + 4);
        }

        // 3. Map Data Points
        const points = data.points.map((p, idx) => {
            const x = padding.left + (idx / Math.max(1, data.points.length - 1)) * chartW;
            const y = padding.top + chartH - ((p.value - minVal) / (maxVal - minVal)) * chartH;
            return { x, y, data: p };
        });
        this.renderedPoints = points;

        if (points.length < 2) return;

        // 4. Draw Comparison Line (if enabled)
        if (this.compareWithPrevious && this.previousPeriodData && this.previousPeriodData.length >= points.length) {
            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = 'rgba(100, 116, 139, 0.5)';
            ctx.lineWidth = 2;

            for (let i = 0; i < points.length; i++) {
                const prevY = padding.top + chartH - ((this.previousPeriodData[i] - minVal) / (maxVal - minVal)) * chartH;
                if (i === 0) ctx.moveTo(points[i].x, prevY);
                else ctx.lineTo(points[i].x, prevY);
            }
            ctx.stroke();
            ctx.restore();
        }

        // 5. Draw Soft Area Fill
        const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
        gradient.addColorStop(0, cfg.fillColor);
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0.0)');

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 0; i < points.length - 1; i++) {
            const xc = (points[i].x + points[i + 1].x) / 2;
            const yc = (points[i].y + points[i + 1].y) / 2;
            ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
        ctx.lineTo(points[points.length - 1].x, height - padding.bottom);
        ctx.lineTo(points[0].x, height - padding.bottom);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        // 6. Draw Primary Bezier Smooth Plotted Line
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 0; i < points.length - 1; i++) {
            const xc = (points[i].x + points[i + 1].x) / 2;
            const yc = (points[i].y + points[i + 1].y) / 2;
            ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
        ctx.strokeStyle = cfg.lineColor;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // 7. Draw Individual Points on 7D or LIVE
        if (this.selectedRange === '7D' || this.selectedRange === 'LIVE') {
            points.forEach((p, idx) => {
                if (idx === points.length - 1) return;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
                ctx.fillStyle = '#FFFFFF';
                ctx.fill();
                ctx.strokeStyle = cfg.lineColor;
                ctx.lineWidth = 2;
                ctx.stroke();
            });
        }

        // 8. Draw Latest Value Animated Pulsing Point Marker
        const latestPoint = points[points.length - 1];
        if (latestPoint) {
            ctx.beginPath();
            ctx.arc(latestPoint.x, latestPoint.y, 10, 0, Math.PI * 2);
            ctx.fillStyle = cfg.fillColor;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(latestPoint.x, latestPoint.y, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.strokeStyle = cfg.lineColor;
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(latestPoint.x, latestPoint.y, 3, 0, Math.PI * 2);
            ctx.fillStyle = cfg.lineColor;
            ctx.fill();
        }

        // 9. Draw X-Axis Sampled Time Labels
        ctx.fillStyle = '#6F7B8B';
        ctx.textAlign = 'center';
        const labelInterval = Math.max(1, Math.floor(points.length / 6));
        points.forEach((p, idx) => {
            if (idx % labelInterval === 0 || idx === points.length - 1) {
                ctx.fillText(p.data.label, p.x, height - 12);
            }
        });

        // 10. Draw Hover Guide Line & Highlight Dot
        if (this.hoverIndex >= 0 && this.hoverIndex < points.length) {
            const hp = points[this.hoverIndex];

            ctx.beginPath();
            ctx.moveTo(hp.x, padding.top);
            ctx.lineTo(hp.x, height - padding.bottom);
            ctx.strokeStyle = 'rgba(34, 48, 66, 0.28)';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(hp.x, hp.y, 9, 0, Math.PI * 2);
            ctx.fillStyle = cfg.fillColor;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(hp.x, hp.y, 5, 0, Math.PI * 2);
            ctx.fillStyle = cfg.lineColor;
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    },

    setupCanvasEvents: function() {
        const wrapper = document.getElementById('trend-canvas-wrapper');
        const tooltip = document.getElementById('trend-hover-tooltip');
        if (!wrapper || !tooltip) return;

        wrapper.onmousemove = (e) => {
            if (!this.renderedPoints || this.renderedPoints.length === 0) return;
            const rect = wrapper.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;

            let closestIdx = 0;
            let minDiff = Infinity;
            this.renderedPoints.forEach((p, idx) => {
                const diff = Math.abs(p.x - mouseX);
                if (diff < minDiff) {
                    minDiff = diff;
                    closestIdx = idx;
                }
            });

            this.hoverIndex = closestIdx;
            const hp = this.renderedPoints[closestIdx];
            this.drawChart();

            const pt = hp.data;
            const cfg = this.metricsConfig[this.selectedMetric];
            const avgDiff = Math.round((pt.value - (this.currentData?.average || 0)) * 10) / 10;
            const diffText = avgDiff >= 0 ? `+${avgDiff}` : `${avgDiff}`;
            const isLivePoint = this.selectedRange === 'LIVE' || closestIdx === this.renderedPoints.length - 1;

            tooltip.innerHTML = `
                <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">
                    ${pt.label} • ${isLivePoint ? 'Live Telemetry' : 'Historical Data'}
                </div>
                <div style="font-size: 18px; font-weight: 800; color: var(--text-main); margin: 2px 0;">
                    ${pt.value} <span style="font-size: 12px; font-weight: 700; color: var(--text-secondary);">${cfg.unit}</span>
                </div>
                <div style="font-size: 11px; font-weight: 600; color: ${avgDiff >= 0 ? 'var(--blue-deep)' : 'var(--pink-deep)'};">
                    ${diffText} ${cfg.unit} vs period average
                </div>
                <div style="font-size: 10px; color: var(--text-muted); margin-top: 4px;">
                    Baseline: ${cfg.baseline.text}
                </div>
            `;

            tooltip.classList.remove('hidden');
            let tooltipX = hp.x - 85;
            if (tooltipX < 10) tooltipX = 10;
            if (tooltipX + 170 > rect.width) tooltipX = rect.width - 180;

            let tooltipY = hp.y - 95;
            if (tooltipY < 10) tooltipY = hp.y + 15;

            tooltip.style.left = `${tooltipX}px`;
            tooltip.style.top = `${tooltipY}px`;
        };

        wrapper.onmouseleave = () => {
            this.hoverIndex = -1;
            tooltip.classList.add('hidden');
            this.drawChart();
        };
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.HealthTrendsManager.init();
});
