/**
 * FemiAI Workspace — Central Health Intelligence Hub Controller
 * Manages Overview, Patterns, Relationships, Assessments, and Full-size Ask FemiAI Conversation.
 */

window.FemiAIWorkspace = {
    activeTab: 'overview',
    currentTimelineRange: 'today',
    currentPatternCategory: 'all',
    currentPatternRange: '30d',
    currentRelRange: '30d',
    conversationId: null,
    isChatSending: false,
    overviewData: null,
    patternsData: null,
    relationshipsData: null,
    assessmentsData: null,

    init: function () {
        this.renderShell();
        this.loadOverview();
        
        // Listen for global data updates
        document.addEventListener('femcare:dataUpdated', (e) => {
            this.onDataUpdated(e.detail);
        });
    },

    onRouteActivated: function () {
        const container = document.getElementById('ai-assistant') || document.getElementById('ai-assistant-view');
        if (container && (!container.querySelector('.femiai-ws-container'))) {
            this.renderShell();
        }
        this.switchTab(this.activeTab || 'overview');
    },


    onDataUpdated: function (data) {
        // Refresh active workspace tab data smoothly in background
        if (this.activeTab === 'overview') this.loadOverview(true);
        else if (this.activeTab === 'patterns') this.loadPatterns(this.currentPatternCategory, this.currentPatternRange, true);
        else if (this.activeTab === 'relationships') this.loadRelationships(this.currentRelRange, true);
    },

    // ── 1. Workspace Outer Shell & Tabs ─────────────────────────────────────────
    renderShell: function () {
        const container = document.getElementById('ai-assistant-view') || document.getElementById('ai-assistant');
        if (!container) return;

        container.innerHTML = `
            <div class="femiai-ws-container">
                <!-- Premium Compact Hero -->
                <div class="femiai-ws-hero card-panel" style="position:relative; overflow:hidden;">
                    <div class="ambient-bg-shape ambient-pink" style="width:280px;height:280px;top:-60px;right:-40px;opacity:0;"></div>
                    <div class="ambient-bg-shape ambient-blue" style="width:200px;height:200px;bottom:-30px;left:20px;opacity:0;"></div>
                    <div class="femiai-ws-hero-content" style="position:relative;z-index:1;">
                        <div class="femiai-ws-pill hero-layer-1">
                            <span class="status-dot-pulse"></span>
                            <span>CENTRAL HEALTH INTELLIGENCE HUB</span>
                        </div>
                        <h2 class="femiai-ws-title hero-layer-2">Your health, connected.</h2>
                        <p class="femiai-ws-subtitle hero-layer-3">
                            FemiAI brings together your recorded FemCare information to help you understand meaningful patterns over time.
                        </p>
                    </div>
                    <div class="femiai-ws-hero-band-badge ws-hero-connected" id="ws-hero-band-badge" style="position:relative;z-index:1;">
                        <span class="live-pulse-dot" style="background: var(--status-green);"></span>
                        <div style="text-align: left;">
                            <strong style="font-size: 12px; color: var(--text-main); display: block;" id="ws-band-title">FemCare Band</strong>
                            <span style="font-size: 10.5px; color: var(--text-secondary);" id="ws-band-sub">Live Telemetry Active</span>
                        </div>
                    </div>
                </div>

                <!-- 5 Primary Workspace Navigation Tabs -->
                <div class="femiai-ws-tab-bar">
                    <button class="femiai-tab-btn active" data-wstab="overview" onclick="window.FemiAIWorkspace.switchTab('overview')">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                        <span>Overview</span>
                    </button>
                    <button class="femiai-tab-btn" data-wstab="patterns" onclick="window.FemiAIWorkspace.switchTab('patterns')">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                        <span>Patterns</span>
                    </button>
                    <button class="femiai-tab-btn" data-wstab="relationships" onclick="window.FemiAIWorkspace.switchTab('relationships')">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        <span>Relationships</span>
                    </button>
                    <button class="femiai-tab-btn" data-wstab="assessments" onclick="window.FemiAIWorkspace.switchTab('assessments')">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                        <span>Assessments</span>
                    </button>
                    <button class="femiai-tab-btn femiai-chat-tab-btn" data-wstab="chat" onclick="window.FemiAIWorkspace.switchTab('chat')">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                        <span>Ask FemiAI ✨</span>
                    </button>
                </div>

                <!-- Tab Body Stage Area -->
                <div id="femiai-tab-stage" class="femiai-tab-stage">
                    <!-- Dynamic Content Injected Here -->
                </div>

                <!-- Technical Research & Model Information (Expandable Section) -->
                <div class="femiai-research-accordion card-panel">
                    <div class="femiai-research-header" onclick="window.FemiAIWorkspace.toggleResearchAccordion()">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <div class="research-icon">🔬</div>
                            <div>
                                <h4 style="font-size: 14px; font-weight: 700; color: var(--text-main); margin: 0;">Research & Model Information</h4>
                                <span style="font-size: 11.5px; color: var(--text-secondary);">Validation metrics & dataset architecture</span>
                            </div>
                        </div>
                        <span id="research-accordion-arrow" style="font-size: 13px; color: var(--text-muted); transition: transform 0.2s ease;">▼</span>
                    </div>
                    <div id="femiai-research-body" class="femiai-research-body hidden">
                        <div class="research-grid">
                            <div class="research-card">
                                <strong>PCOS Dataset Model</strong>
                                <p>Random Forest Classifier trained on clinical features.</p>
                                <div class="research-stat">Validation ROC-AUC: <strong>0.604</strong></div>
                                <span class="research-tag">Pattern Risk Indicator</span>
                            </div>
                            <div class="research-card">
                                <strong>Thyroid Wellness Model</strong>
                                <p>Multi-feature classification on thyroid disease records.</p>
                                <div class="research-stat">Validation Accuracy: <strong>93.5%</strong></div>
                                <span class="research-tag">Decision Support Reference</span>
                            </div>
                            <div class="research-card">
                                <strong>Menstrual Discomfort Predictor</strong>
                                <p>Regression model correlating cycle phase & symptom records.</p>
                                <div class="research-stat">Model Score R²: <strong>0.776</strong></div>
                                <span class="research-tag">Discomfort Awareness</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    switchTab: function (tabId) {
        this.activeTab = tabId;
        
        // Update tab buttons
        document.querySelectorAll('.femiai-tab-btn').forEach(btn => {
            if (btn.getAttribute('data-wstab') === tabId) btn.classList.add('active');
            else btn.classList.remove('active');
        });

        // Route to tab loader
        if (tabId === 'overview') this.loadOverview();
        else if (tabId === 'patterns') this.loadPatterns(this.currentPatternCategory, this.currentPatternRange);
        else if (tabId === 'relationships') this.loadRelationships(this.currentRelRange);
        else if (tabId === 'assessments') this.loadAssessments();
        else if (tabId === 'chat') this.loadChat();
    },

    toggleResearchAccordion: function () {
        const body = document.getElementById('femiai-research-body');
        const arrow = document.getElementById('research-accordion-arrow');
        if (body) {
            const isHidden = body.classList.contains('hidden');
            if (isHidden) {
                body.classList.remove('hidden');
                if (arrow) arrow.style.transform = 'rotate(180deg)';
            } else {
                body.classList.add('hidden');
                if (arrow) arrow.style.transform = 'rotate(0deg)';
            }
        }
    },

    // ── 2. TAB 1: OVERVIEW (My Health Today, Focus, Metrics, Coverage, Timeline) ──
    loadOverview: async function (silent = false) {
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        if (!silent) {
            stage.innerHTML = `
                <div class="ws-loading-skeleton">
                    <div class="skeleton-card" style="height: 120px; margin-bottom: 20px;"></div>
                    <div class="skeleton-card" style="height: 140px; margin-bottom: 20px;"></div>
                    <div class="grid-4 mb-3" style="display:grid; grid-template-columns: repeat(4, 1fr); gap: 14px;">
                        <div class="skeleton-card" style="height: 90px;"></div>
                        <div class="skeleton-card" style="height: 90px;"></div>
                        <div class="skeleton-card" style="height: 90px;"></div>
                        <div class="skeleton-card" style="height: 90px;"></div>
                    </div>
                </div>
            `;
        }

        try {
            const token = window.ApiClient ? window.ApiClient.getToken() : null;
            const baseUrl = window.API_BASE_URL || '/api';
            const res = await fetch(`${baseUrl}/workspace/overview`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.status === 'success' && data.overview) {
                this.overviewData = data.overview;
                this.renderOverview(data.overview);
            }
        } catch (err) {
            console.error("Failed to load workspace overview:", err);
            if (!silent) {
                stage.innerHTML = `
                    <div class="card-panel error-state-box">
                        <p>We couldn't load your health intelligence overview.</p>
                        <button class="btn btn-secondary btn-sm" onclick="window.FemiAIWorkspace.loadOverview()">Retry</button>
                    </div>
                `;
            }
        }
    },

    renderOverview: function (ov) {
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        const focus = ov.todays_focus || {};
        const quick = ov.quick_metrics || [];
        const coverage = ov.data_coverage || [];
        const recs = ov.recommendations || [];
        const thisWeek = ov.this_week || {};

        stage.innerHTML = `
            <div class="ws-overview-grid">
                <!-- 1. My Health Today Narrative -->
                <div class="card-panel ws-today-narrative-card">
                    <div class="flex-between mb-2">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span class="icon-bubble pink">✨</span>
                            <h3 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">My Health Today</h3>
                        </div>
                        <span class="data-badge green-bg">Deterministic Real-Time Analysis</span>
                    </div>
                    <p class="ws-narrative-text">${ov.health_today_narrative || "Your recorded health information is steady today."}</p>
                </div>

                <!-- 2. Today's Focus Card -->
                <div class="card-panel ws-focus-card">
                    <div class="focus-eyebrow">TODAY'S FOCUS • ${focus.topic || 'Autonomic Recovery'}</div>
                    <h3 class="focus-title">${focus.headline || 'Support Biological Balance'}</h3>
                    <p class="focus-desc">${focus.explanation || ''}</p>
                    <div class="focus-actions">
                        <button class="btn btn-primary btn-sm" onclick="window.FemiAIWorkspace.executeFocusAction('${focus.action_type}', '${focus.action_target}')">
                            ${focus.action_label || 'Begin Practice'}
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="window.FemiAIWorkspace.showWhyModal('${encodeURIComponent(focus.why_text || '')}')">
                            Why?
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="window.FemiAIWorkspace.askFemiAIAboutFocus('${focus.topic}')">
                            Ask FemiAI
                        </button>
                    </div>
                </div>

                <!-- 3. Quick Health Metrics (8 Cards with Sources) -->
                <div>
                    <div class="flex-between mb-2">
                        <h4 style="font-size: 15px; font-weight: 800; color: var(--text-main); margin: 0;">Quick Health Telemetry</h4>
                        <span class="text-xs text-muted">Direct database & wearable values</span>
                    </div>
                    <div class="ws-metrics-grid">
                        ${quick.map(m => `
                            <div class="ws-metric-card" onclick="window.FemiAIWorkspace.handleMetricClick('${m.id}')">
                                <div class="flex-between mb-1">
                                    <span class="ws-metric-lbl">${m.label}</span>
                                    <span class="ws-src-tag">${m.source}</span>
                                </div>
                                <div class="ws-metric-num">${m.value}</div>
                                <div class="ws-metric-sub">${m.subtext}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- 4. Data Coverage & This Week Summary -->
                <div class="two-col-layout mb-3">
                    <!-- Health Data Coverage -->
                    <div class="card-panel">
                        <div class="flex-between mb-3">
                            <h4 style="font-size: 15px; font-weight: 800; color: var(--text-main); margin: 0;">Your Health Data Coverage</h4>
                            <span class="text-xs text-muted">Availability status</span>
                        </div>
                        <div class="ws-coverage-list">
                            ${coverage.map(c => `
                                <div class="ws-coverage-item">
                                    <span>${c.module}</span>
                                    <span class="ws-cov-badge ${c.level}">${c.status}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- This Week Summary -->
                    <div class="card-panel">
                        <div class="flex-between mb-2">
                            <h4 style="font-size: 15px; font-weight: 800; color: var(--text-main); margin: 0;">This Week in Numbers</h4>
                            <button class="btn btn-secondary btn-sm" style="font-size: 11px; padding: 3px 10px;" onclick="window.navigateToRoute('reports')">View Report</button>
                        </div>
                        <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.55; margin-bottom: 14px;">
                            ${thisWeek.summary_narrative || "Symptom and biometric records logged regularly this week."}
                        </p>
                        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 10px; text-align: center;">
                            <div class="stat-mini-pill">
                                <strong>${thisWeek.symptoms_days || 0}d</strong>
                                <span>Symptoms Logged</span>
                            </div>
                            <div class="stat-mini-pill">
                                <strong>${thisWeek.wellness_sessions || 0}</strong>
                                <span>Wellness Sessions</span>
                            </div>
                            <div class="stat-mini-pill">
                                <strong>${thisWeek.water_days || 0}d</strong>
                                <span>Hydration Tracked</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 5. Today's Timeline -->
                <div class="card-panel mb-3">
                    <div class="flex-between flex-wrap mb-3" style="gap:10px;">
                        <div>
                            <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">Health Timeline</h4>
                            <span class="text-xs text-muted">Chronological records from your database</span>
                        </div>
                        <div class="filter-tabs" style="margin-bottom: 0;">
                            <button class="filter-tab ${this.currentTimelineRange === 'today' ? 'active' : ''}" onclick="window.FemiAIWorkspace.loadTimeline('today')">Today</button>
                            <button class="filter-tab ${this.currentTimelineRange === 'yesterday' ? 'active' : ''}" onclick="window.FemiAIWorkspace.loadTimeline('yesterday')">Yesterday</button>
                            <button class="filter-tab ${this.currentTimelineRange === '7d' ? 'active' : ''}" onclick="window.FemiAIWorkspace.loadTimeline('7d')">7 Days</button>
                        </div>
                    </div>
                    <div id="ws-timeline-container">
                        <!-- Loaded dynamically -->
                    </div>
                </div>

                <!-- 6. Personalized Guidance (Central Recommendation Engine) -->
                <div>
                    <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin-bottom: 12px;">Recommended for You</h4>
                    <div class="ws-recs-grid">
                        ${recs.map(r => `
                            <div class="card-panel ws-rec-card">
                                <div class="flex-between mb-2">
                                    <span class="tag-btn active" style="font-size:10px; padding:2px 8px;">${r.category || 'Guidance'}</span>
                                    <span class="text-xs text-muted">${r.data_source || 'Clinical Rule Engine'}</span>
                                </div>
                                <h4 style="font-size: 15px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">${r.title}</h4>
                                <p style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 12px; flex: 1;">${r.explanation || r.description || ''}</p>
                                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                    <button class="btn btn-primary btn-sm" onclick="window.FemiAIWorkspace.triggerAction('${r.action_type || 'OPEN_ROUTE'}', '${r.action_target || 'wellness'}')">
                                        ${r.action_label || 'Take Action'}
                                    </button>
                                    <button class="btn btn-secondary btn-sm" onclick="window.FemiAIWorkspace.askFemiAIAboutRecommendation('${r.title}')">
                                        Ask FemiAI
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        this.loadTimeline(this.currentTimelineRange);
    },

    loadTimeline: async function (range = 'today') {
        this.currentTimelineRange = range;
        const container = document.getElementById('ws-timeline-container');
        if (!container) return;

        // Update tab buttons
        document.querySelectorAll('#femiai-tab-stage .filter-tab').forEach(b => {
            if (b.textContent.toLowerCase().includes(range)) b.classList.add('active');
            else b.classList.remove('active');
        });

        container.innerHTML = `<div class="text-sm text-muted" style="padding: 12px 0;">Loading events...</div>`;

        try {
            const token = window.ApiClient ? window.ApiClient.getToken() : null;
            const baseUrl = window.API_BASE_URL || '/api';
            const res = await fetch(`${baseUrl}/workspace/timeline?range=${range}`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.status === 'success' && data.events) {
                this.renderTimelineEvents(data.events);
            }
        } catch (err) {
            container.innerHTML = `<div class="text-sm text-secondary">No timeline events available for this period.</div>`;
        }
    },

    renderTimelineEvents: function (events) {
        const container = document.getElementById('ws-timeline-container');
        if (!container) return;

        if (!events || events.length === 0) {
            container.innerHTML = `<div class="ws-empty-state">No events recorded for this selected timeframe.</div>`;
            return;
        }

        container.innerHTML = `
            <div class="ws-timeline-stream">
                ${events.map(e => `
                    <div class="ws-timeline-row">
                        <div class="ws-tl-time">${e.formatted_time}</div>
                        <div class="ws-tl-node">${e.icon}</div>
                        <div class="ws-tl-content">
                            <div class="flex-between">
                                <strong>${e.title}</strong>
                                <span class="ws-src-tag">${e.source}</span>
                            </div>
                            <p>${e.detail}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    // ── 3. TAB 2: PATTERNS (Over Time, Categories, Charts, Comparisons) ────────
    loadPatterns: async function (category = 'all', range = '30d', silent = false) {
        this.currentPatternCategory = category;
        this.currentPatternRange = range;
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        if (!silent) {
            stage.innerHTML = `
                <div class="ws-loading-skeleton">
                    <div class="skeleton-card" style="height: 180px; margin-bottom: 20px;"></div>
                    <div class="skeleton-card" style="height: 220px;"></div>
                </div>
            `;
        }

        try {
            const token = window.ApiClient ? window.ApiClient.getToken() : null;
            const baseUrl = window.API_BASE_URL || '/api';
            const res = await fetch(`${baseUrl}/workspace/patterns?category=${category}&range=${range}`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.status === 'success' && data.patterns) {
                this.patternsData = data.patterns;
                this.renderPatterns(data.patterns);
            }
        } catch (err) {
            stage.innerHTML = `<div class="card-panel error-state-box"><p>We couldn't load pattern intelligence.</p></div>`;
        }
    },

    renderPatterns: function (p) {
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        const observations = p.observations || [];
        const series = p.chart_series || [];
        const delta = p.comparison_delta || {};
        const topSymptoms = p.top_symptoms || [];

        stage.innerHTML = `
            <div class="ws-patterns-view">
                <!-- Filter Bar -->
                <div class="flex-between flex-wrap mb-4" style="gap:12px;">
                    <div>
                        <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin:0;">Patterns Over Time</h3>
                        <p class="text-xs text-secondary">Deterministic physiological pattern observations derived from recorded history.</p>
                    </div>
                    <div class="filter-tabs" style="margin-bottom: 0;">
                        <button class="filter-tab ${this.currentPatternRange === '7d' ? 'active' : ''}" onclick="window.FemiAIWorkspace.loadPatterns('${this.currentPatternCategory}', '7d')">7 Days</button>
                        <button class="filter-tab ${this.currentPatternRange === '30d' ? 'active' : ''}" onclick="window.FemiAIWorkspace.loadPatterns('${this.currentPatternCategory}', '30d')">30 Days</button>
                        <button class="filter-tab ${this.currentPatternRange === '90d' ? 'active' : ''}" onclick="window.FemiAIWorkspace.loadPatterns('${this.currentPatternCategory}', '90d')">3 Months</button>
                        <button class="filter-tab ${this.currentPatternRange === '180d' ? 'active' : ''}" onclick="window.FemiAIWorkspace.loadPatterns('${this.currentPatternCategory}', '180d')">6 Months</button>
                    </div>
                </div>

                <!-- Observations Cards -->
                <div class="ws-observations-grid mb-4">
                    ${observations.map(obs => `
                        <div class="card-panel ws-obs-card">
                            <div class="flex-between mb-2">
                                <span class="tag-btn active" style="font-size:10px; padding:2px 8px;">${obs.category.toUpperCase()}</span>
                                <span class="text-xs text-muted">${obs.topic}</span>
                            </div>
                            <h4 style="font-size: 15px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">${obs.statement}</h4>
                            <p style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; margin:0;">${obs.detail}</p>
                        </div>
                    `).join('')}
                </div>

                <!-- Interactive Biometric Chart Container -->
                <div class="card-panel mb-4">
                    <div class="flex-between mb-3">
                        <div>
                            <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">Resting Heart Rate & HRV Baseline Trend</h4>
                            <span class="text-xs text-muted">Daily average values in selected time window</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:12px; font-size:12px;">
                            <span style="display:inline-flex; align-items:center; gap:4px; color:var(--pink-deep); font-weight:700;">● HR (bpm)</span>
                            <span style="display:inline-flex; align-items:center; gap:4px; color:var(--blue-deep); font-weight:700;">● HRV (ms)</span>
                        </div>
                    </div>
                    <div class="ws-chart-bars-container">
                        ${series.map(s => `
                            <div class="ws-chart-col" title="${s.date}: HR ${s.hr} bpm, HRV ${s.hrv} ms, Stress ${s.stress}">
                                <div class="ws-bar-track">
                                    <div class="ws-bar-fill pink" style="height: ${Math.min(100, Math.max(10, (s.hr - 50) * 2.5))}%;"></div>
                                </div>
                                <div class="ws-bar-date">${s.date}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Compare Periods Delta Block -->
                <div class="card-panel">
                    <div class="flex-between mb-2">
                        <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">Compare with Previous Period</h4>
                        <span class="data-badge green-bg">Last ${delta.period_days || 30} Days vs Prior ${delta.period_days || 30} Days</span>
                    </div>
                    <div class="ws-compare-grid">
                        <div class="ws-compare-item">
                            <span class="lbl">Resting Heart Rate</span>
                            <strong class="val">${delta.hr_diff >= 0 ? '+' : ''}${delta.hr_diff || 0} bpm</strong>
                            <span class="desc">Baseline change</span>
                        </div>
                        <div class="ws-compare-item">
                            <span class="lbl">Heart Rate Variability</span>
                            <strong class="val">${delta.hrv_diff >= 0 ? '+' : ''}${delta.hrv_diff || 0} ms</strong>
                            <span class="desc">Autonomic variation</span>
                        </div>
                        <div class="ws-compare-item">
                            <span class="lbl">Daily Hydration</span>
                            <strong class="val">${delta.water_diff_l >= 0 ? '+' : ''}${delta.water_diff_l || 0} L</strong>
                            <span class="desc">Logged liquid volume</span>
                        </div>
                        <div class="ws-compare-item">
                            <span class="lbl">Confirmed Symptoms</span>
                            <strong class="val">${delta.symptom_count_cur || 0} vs ${delta.symptom_count_prev || 0}</strong>
                            <span class="desc">Logged occurrences</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // ── 4. TAB 3: RELATIONSHIPS (Cross-Modal Associations & Non-Causation) ─────
    loadRelationships: async function (range = '30d') {
        this.currentRelRange = range;
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        stage.innerHTML = `<div class="ws-loading-skeleton"><div class="skeleton-card" style="height: 300px;"></div></div>`;

        try {
            const token = window.ApiClient ? window.ApiClient.getToken() : null;
            const baseUrl = window.API_BASE_URL || '/api';
            const res = await fetch(`${baseUrl}/workspace/relationships?range=${range}`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.status === 'success' && data.relationships) {
                this.relationshipsData = data.relationships;
                this.renderRelationships(data.relationships);
            }
        } catch (err) {
            stage.innerHTML = `<div class="card-panel error-state-box"><p>We couldn't analyze health relationships.</p></div>`;
        }
    },

    renderRelationships: function (rels) {
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        stage.innerHTML = `
            <div class="ws-relationships-view">
                <div class="page-header mb-3">
                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin:0;">Recorded Health Associations</h3>
                    <p class="text-xs text-secondary">
                        Explores statistical pairings across sleep, cycle phase, hydration, and wearable signals.
                    </p>
                </div>

                <div class="ws-rels-grid">
                    ${rels.map(r => `
                        <div class="card-panel ws-rel-card ${r.is_sufficient_data ? 'active-rel' : 'sparse-rel'}">
                            <div class="flex-between mb-2">
                                <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">${r.pair}</h4>
                                <span class="data-badge ${r.is_sufficient_data ? 'green-bg' : 'gray-bg'}">
                                    ${r.is_sufficient_data ? '● Observed Association' : '○ Insufficient Data'}
                                </span>
                            </div>
                            <p class="ws-rel-finding">${r.finding}</p>
                            
                            <div class="ws-rel-disclaimer">
                                🛡️ <em>${r.disclaimer}</em>
                            </div>

                            <div class="ws-rel-guidance">
                                <strong>Suggested Guidance:</strong> ${r.guidance}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    },

    // ── 5. TAB 4: ASSESSMENTS (PCOS & Thyroid Pattern Summaries) ───────────────
    loadAssessments: async function () {
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        stage.innerHTML = `<div class="ws-loading-skeleton"><div class="skeleton-card" style="height: 280px;"></div></div>`;

        try {
            const token = window.ApiClient ? window.ApiClient.getToken() : null;
            const baseUrl = window.API_BASE_URL || '/api';
            const res = await fetch(`${baseUrl}/workspace/assessments`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.status === 'success' && data.assessments) {
                this.assessmentsData = data.assessments;
                this.renderAssessments(data.assessments);
            }
        } catch (err) {
            stage.innerHTML = `<div class="card-panel error-state-box"><p>We couldn't load assessments summary.</p></div>`;
        }
    },

    renderAssessments: function (ass) {
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        const pcos = ass.pcos || {};
        const thyroid = ass.thyroid || {};

        stage.innerHTML = `
            <div class="ws-assessments-view">
                <div class="page-header mb-3">
                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin:0;">Health Pattern Assessments</h3>
                    <p class="text-xs text-secondary">
                        Aggregated clinical decision support reviews. Assessments provide pattern awareness only and do not constitute clinical diagnoses.
                    </p>
                </div>

                <div class="two-col-layout">
                    <!-- PCOS Pattern Awareness Card -->
                    <div class="card-panel ws-ass-card">
                        <div class="flex-between mb-2">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span class="icon-bubble pink">🌸</span>
                                <h4 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin: 0;">PCOS Pattern Awareness</h4>
                            </div>
                            <span class="data-badge green-bg">${pcos.data_completeness || 'Good Coverage'}</span>
                        </div>
                        <div class="ass-result-badge">${pcos.status || 'Active Pattern Review'}</div>
                        <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.55; margin-bottom: 14px;">
                            ${pcos.guidance || ''}
                        </p>
                        <div class="ass-factors-list mb-3">
                            <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-bottom: 6px;">Evaluated Indicators:</div>
                            ${(pcos.factors_considered || []).map(f => `<div class="ass-factor-item">• ${f}</div>`).join('')}
                        </div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 16px;">Last evaluated: ${pcos.last_assessed}</div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button class="btn btn-primary btn-sm" onclick="window.navigateToRoute('pcos')">View Assessment</button>
                            <button class="btn btn-secondary btn-sm" onclick="window.FemiAIWorkspace.askFemiAIAboutAssessment('PCOS')">Ask FemiAI</button>
                        </div>
                    </div>

                    <!-- Thyroid Pattern Awareness Card -->
                    <div class="card-panel ws-ass-card">
                        <div class="flex-between mb-2">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span class="icon-bubble blue">🦋</span>
                                <h4 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin: 0;">Thyroid Pattern Awareness</h4>
                            </div>
                            <span class="data-badge blue-bg">${thyroid.data_completeness || 'Labs Entered'}</span>
                        </div>
                        <div class="ass-result-badge blue">${thyroid.status || 'Lab Review Available'}</div>
                        <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.55; margin-bottom: 14px;">
                            ${thyroid.guidance || ''}
                        </p>
                        <div class="ass-factors-list mb-3">
                            <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-bottom: 6px;">Evaluated Indicators:</div>
                            ${(thyroid.factors_considered || []).map(f => `<div class="ass-factor-item">• ${f}</div>`).join('')}
                        </div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 16px;">Last evaluated: ${thyroid.last_assessed}</div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button class="btn btn-primary btn-sm" onclick="window.navigateToRoute('thyroid')">View Assessment</button>
                            <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('thyroid')">Add Lab Info</button>
                            <button class="btn btn-secondary btn-sm" onclick="window.FemiAIWorkspace.askFemiAIAboutAssessment('Thyroid')">Ask FemiAI</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // ── 6. TAB 5: ASK FEMIAI (Full-Size Conversational Health Assistant) ───────
    loadChat: function () {
        const stage = document.getElementById('femiai-tab-stage');
        if (!stage) return;

        stage.innerHTML = `
            <div class="ws-chat-layout card-panel">
                <div class="ws-chat-header">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="femiai-avatar-icon">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2.2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/><path d="M12 6v4m0 4h.01"/></svg>
                        </div>
                        <div>
                            <h3 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">Ask FemiAI About Your Health</h3>
                            <span style="font-size: 11.5px; color: var(--text-secondary);">Ask questions about your recorded FemCare information or general health concepts.</span>
                        </div>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="window.AIAssistantManager.generateDoctorSummary()">
                        📄 Clinical Summary
                    </button>
                </div>

                <div class="ws-chat-messages" id="ws-full-chat-stream">
                    <div class="femiai-message bot">
                        <div class="femiai-msg-avatar">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/></svg>
                        </div>
                        <div class="femiai-msg-content">
                            <p style="margin:0 0 6px 0;">Hello Maya! I'm <strong>FemiAI</strong>, your health companion.</p>
                            <p style="margin:0;">I am connected to your live cycle context, wearable biometrics, and pattern assessments. How can I assist you right now?</p>
                        </div>
                    </div>
                </div>

                <!-- Prompt Suggestions Bar -->
                <div class="ws-chat-suggestions">
                    <button class="femiai-pill" onclick="window.FemiAIWorkspace.sendChatMessage('How am I today?')">📋 How am I today?</button>
                    <button class="femiai-pill" onclick="window.FemiAIWorkspace.sendChatMessage('What should I focus on today?')">🎯 What should I focus on?</button>
                    <button class="femiai-pill" onclick="window.FemiAIWorkspace.sendChatMessage('Why am I tired?')">😴 Why am I tired?</button>
                    <button class="femiai-pill" onclick="window.FemiAIWorkspace.sendChatMessage('What changed this week?')">📊 What changed this week?</button>
                    <button class="femiai-pill" onclick="window.FemiAIWorkspace.sendChatMessage('Explain my PCOS assessment')">🌸 Explain PCOS</button>
                    <button class="femiai-pill" onclick="window.FemiAIWorkspace.sendChatMessage('What data is FemiAI using?')">🔒 Data Transparency</button>
                </div>

                <!-- Input Box -->
                <div class="ws-chat-input-bar">
                    <textarea id="ws-chat-textarea" rows="1" placeholder="Ask anything about your health, cycle, or biometrics..." onkeydown="window.FemiAIWorkspace.handleChatKey(event)"></textarea>
                    <button id="ws-chat-send-btn" class="btn btn-primary" onclick="window.FemiAIWorkspace.sendChatMessage()" title="Send">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    </button>
                </div>
            </div>
        `;
    },

    handleChatKey: function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.sendChatMessage();
        }
    },

    sendChatMessage: async function (presetText = null) {
        const input = document.getElementById('ws-chat-textarea');
        const text = presetText || (input ? input.value.trim() : '');
        if (!text || this.isChatSending) return;

        if (input && !presetText) input.value = '';

        const stream = document.getElementById('ws-full-chat-stream');
        if (stream) {
            // Append User Message
            const userMsgDiv = document.createElement('div');
            userMsgDiv.className = 'femiai-message user';
            userMsgDiv.innerHTML = `
                <div class="femiai-msg-content"><p style="margin:0;">${this.escapeHtml(text)}</p></div>
            `;
            stream.appendChild(userMsgDiv);

            // Typing Indicator
            const typingDiv = document.createElement('div');
            typingDiv.id = 'ws-chat-typing';
            typingDiv.className = 'femiai-message bot';
            typingDiv.innerHTML = `
                <div class="femiai-msg-avatar">✨</div>
                <div class="femiai-msg-content"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>
            `;
            stream.appendChild(typingDiv);
            stream.scrollTop = stream.scrollHeight;
        }

        this.isChatSending = true;

        try {
            const token = window.ApiClient ? window.ApiClient.getToken() : null;
            const baseUrl = window.API_BASE_URL || '/api';
            const res = await fetch(`${baseUrl}/ai-assistant/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    message: text,
                    conversation_id: this.conversationId
                })
            });

            const data = await res.json();
            const typing = document.getElementById('ws-chat-typing');
            if (typing) typing.remove();

            if (data.status === 'success') {
                this.conversationId = data.conversation_id || this.conversationId;
                const replyText = data.reply || data.message?.text || "I'm reviewing your request.";
                const actions = data.actions || [];
                const sources = data.context_sources || [];

                if (stream) {
                    const botMsgDiv = document.createElement('div');
                    botMsgDiv.className = 'femiai-message bot';
                    botMsgDiv.innerHTML = `
                        <div class="femiai-msg-avatar">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/></svg>
                        </div>
                        <div class="femiai-msg-content">
                            <div style="line-height:1.6;">${this.formatMarkdown(replyText)}</div>
                            ${sources.length > 0 ? `
                                <div style="margin-top:8px; display:flex; gap:4px; flex-wrap:wrap;">
                                    ${sources.map(s => `<span class="ws-src-tag">${s}</span>`).join('')}
                                </div>
                            ` : ''}
                            ${actions.length > 0 ? `
                                <div class="femiai-msg-actions" style="margin-top:10px; display:flex; gap:6px; flex-wrap:wrap;">
                                    ${actions.map(a => `
                                        <button class="btn btn-secondary btn-sm" onclick="window.FemiAIWorkspace.handleChatAction('${a.type}', '${encodeURIComponent(JSON.stringify(a.payload || {}))}')">
                                            ${a.label}
                                        </button>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                    `;
                    stream.appendChild(botMsgDiv);
                    stream.scrollTop = stream.scrollHeight;
                }
            }
        } catch (err) {
            console.error("Chat error:", err);
            const typing = document.getElementById('ws-chat-typing');
            if (typing) typing.remove();
        } finally {
            this.isChatSending = false;
        }
    },

    handleChatAction: function (type, payloadEncoded) {
        let payload = {};
        try {
            payload = JSON.parse(decodeURIComponent(payloadEncoded));
        } catch (e) {}

        if (type === 'SEND_PROMPT' && payload.prompt) {
            this.sendChatMessage(payload.prompt);
        } else if (type === 'OPEN_CYCLE' || payload.target === 'menstrual') {
            window.navigateToRoute('menstrual');
        } else if (type === 'OPEN_SYMPTOMS' || payload.target === 'symptoms') {
            window.navigateToRoute('symptoms');
        } else if (type === 'OPEN_PCOS' || payload.target === 'pcos') {
            window.navigateToRoute('pcos');
        } else if (type === 'OPEN_THYROID' || payload.target === 'thyroid') {
            window.navigateToRoute('thyroid');
        } else if (type === 'OPEN_TRENDS' || type === 'OPEN_ROUTE') {
            if (payload.metric) window.openTrendsForMetric(payload.metric);
            else window.navigateToRoute('health-trends');
        } else if (type === 'START_WELLNESS_SESSION') {
            if (window.WellnessManager) window.WellnessManager.startSession(payload.content_id || 'breath-calm-5m');
        } else if (type === 'GENERATE_DOCTOR_SUMMARY') {
            if (window.AIAssistantManager) window.AIAssistantManager.generateDoctorSummary();
        } else if (type === 'ADD_WATER') {
            if (window.NutritionTracker) window.NutritionTracker.addWater(payload.amount_ml || 250);
            this.sendChatMessage(`I added ${payload.amount_ml || 250} ml of water.`);
        }
    },

    // ── Helper Actions ────────────────────────────────────────────────────────
    executeFocusAction: function (actionType, actionTarget) {
        if (actionType === 'start_wellness') {
            if (window.WellnessManager) window.WellnessManager.startSession(actionTarget || 'breath-calm-5m');
        } else if (actionType === 'add_water') {
            if (window.NutritionTracker) window.NutritionTracker.addWater(250);
            this.loadOverview(true);
        } else if (actionType === 'switch_tab') {
            this.switchTab(actionTarget);
        }
    },

    showWhyModal: function (encodedText) {
        const text = decodeURIComponent(encodedText);
        if (window.UI) {
            window.UI.showToast(text || "Derived from your latest resting biometrics and cycle timing.", 'info');
        } else {
            alert(text);
        }
    },

    askFemiAIAboutFocus: function (topic) {
        this.switchTab('chat');
        setTimeout(() => {
            this.sendChatMessage(`Why should I focus on ${topic} today?`);
        }, 100);
    },

    askFemiAIAboutRecommendation: function (title) {
        this.switchTab('chat');
        setTimeout(() => {
            this.sendChatMessage(`Explain why '${title}' is recommended for me.`);
        }, 100);
    },

    askFemiAIAboutAssessment: function (type) {
        this.switchTab('chat');
        setTimeout(() => {
            this.sendChatMessage(`Explain my ${type} assessment review.`);
        }, 100);
    },

    handleMetricClick: function (metricId) {
        if (metricId === 'cycle') window.navigateToRoute('menstrual');
        else if (metricId === 'symptoms') window.navigateToRoute('symptoms');
        else if (metricId === 'hydration') window.navigateToRoute('nutrition');
        else if (metricId === 'sleep' || metricId === 'heart_rate' || metricId === 'hrv' || metricId === 'activity' || metricId === 'stress') {
            window.openTrendsForMetric(metricId === 'heart_rate' ? 'heart_rate' : (metricId === 'hrv' ? 'hrv' : metricId));
        }
    },

    triggerAction: function (actionType, target) {
        if (target === 'wellness') window.navigateToRoute('wellness');
        else if (target === 'nutrition') window.navigateToRoute('nutrition');
        else if (target === 'menstrual') window.navigateToRoute('menstrual');
        else if (target === 'symptoms') window.navigateToRoute('symptoms');
        else window.navigateToRoute(target || 'dashboard');
    },

    escapeHtml: function (str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    },

    formatMarkdown: function (text) {
        if (!text) return '';
        let formatted = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n\n/g, '<br><br>')
            .replace(/\n• /g, '<br>• ');
        return formatted;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('ai-assistant') || document.getElementById('ai-assistant-view')) {
        window.FemiAIWorkspace.init();
    }
});

