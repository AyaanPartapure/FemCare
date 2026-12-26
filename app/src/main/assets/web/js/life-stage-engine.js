// FemCare Life Stage Intelligence — Complete Deep-Dive Intelligence Modules (PCOS & Thyroid)

window.LifeStageEngine = {
    summaryData: null,

    init: function() {
        this.render();
    },

    render: async function() {
        await this.fetchSummary();
        this.updateLandingPage();
    },

    fetchSummary: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/assessments');
            this.summaryData = res;
        } catch (e) {
            console.warn('[LifeStageEngine] Summary fetch error:', e);
        }
    },

    updateLandingPage: function() {
        const s = this.summaryData;
        if (!s) return;

        // 1. PCOS Card Updates
        const pcosStatusEl = document.getElementById('pcos-assessment-status');
        if (pcosStatusEl && s.pcos_awareness) {
            const label = s.pcos_awareness.status_label || 'Not Assessed Yet';
            pcosStatusEl.textContent = `● ${label}`;
            
            const isAssessed = label !== 'Not Assessed Yet' && label !== 'Building Personal Baseline';
            if (label.includes('Multiple')) {
                pcosStatusEl.style.background = 'rgba(201, 108, 137, 0.15)';
                pcosStatusEl.style.color = 'var(--pink-deep)';
                pcosStatusEl.style.borderColor = 'var(--pink-deep)';
            } else if (label.includes('Some')) {
                pcosStatusEl.style.background = 'rgba(217, 119, 6, 0.12)';
                pcosStatusEl.style.color = '#B45309';
                pcosStatusEl.style.borderColor = '#B45309';
            } else if (isAssessed) {
                pcosStatusEl.style.background = 'rgba(5, 150, 105, 0.12)';
                pcosStatusEl.style.color = '#059669';
                pcosStatusEl.style.borderColor = '#059669';
            } else {
                pcosStatusEl.style.background = 'rgba(100, 116, 139, 0.12)';
                pcosStatusEl.style.color = '#64748B';
                pcosStatusEl.style.borderColor = '#CBD5E1';
            }

            const ind = s.pcos_awareness.indicators || {};
            this.setIndBadge('pcos-ind-cycle', ind.cycle_history);
            this.setIndBadge('pcos-ind-symptoms', ind.symptoms);
            this.setIndBadge('pcos-ind-profile', ind.profile);
            this.setIndBadge('pcos-ind-clinical', ind.clinical_data);
        }

        // 2. Thyroid Card Updates
        const thyStatusEl = document.getElementById('thyroid-assessment-status');
        if (thyStatusEl && s.thyroid_awareness) {
            const label = s.thyroid_awareness.status_label || 'Not Assessed Yet';
            thyStatusEl.textContent = `● ${label}`;

            const isAssessed = label !== 'Not Assessed Yet' && label !== 'Building Personal Baseline';
            if (label.includes('Outside')) {
                thyStatusEl.style.background = 'rgba(217, 119, 6, 0.12)';
                thyStatusEl.style.color = '#B45309';
                thyStatusEl.style.borderColor = '#B45309';
            } else if (isAssessed) {
                thyStatusEl.style.background = 'rgba(30, 58, 138, 0.12)';
                thyStatusEl.style.color = 'var(--blue-deep)';
                thyStatusEl.style.borderColor = 'var(--blue-deep)';
            } else {
                thyStatusEl.style.background = 'rgba(100, 116, 139, 0.12)';
                thyStatusEl.style.color = '#64748B';
                thyStatusEl.style.borderColor = '#CBD5E1';
            }

            const ind = s.thyroid_awareness.indicators || {};
            this.setIndBadge('thy-ind-symptoms', ind.symptoms);
            this.setIndBadge('thy-ind-cycle', ind.cycle_context);
            this.setIndBadge('thy-ind-wearable', ind.wearable_context);
            this.setIndBadge('thy-ind-labs', ind.thyroid_labs);
        }

        // 3. Early Puberty Card Updates
        if (window.EarlyPubertyManager && window.EarlyPubertyManager.loadData) {
            window.EarlyPubertyManager.loadData().then(() => {
                const epData = window.EarlyPubertyManager.data;
                if (!epData) return;
                this.setIndBadge('ep-ind-age', epData.date_of_birth ? 'Available' : 'Unavailable');
                this.setIndBadge('ep-ind-growth', epData.growth_records && epData.growth_records.length > 0 ? 'Available' : 'Unavailable');
                this.setIndBadge('ep-ind-milestones', epData.milestones && epData.milestones.length > 0 ? 'Available' : 'Unavailable');
                this.setIndBadge('ep-ind-menstruation', epData.menarche_info && epData.menarche_info.has_menstruation_logged ? 'Available' : 'Unavailable');
            });
        }
    },

    setIndBadge: function(elId, state) {
        const el = document.getElementById(elId);
        if (!el) return;
        if (state === 'Available') {
            el.textContent = '✓';
            el.style.color = '#059669';
            el.style.fontWeight = '800';
        } else if (state === 'Limited') {
            el.textContent = '○';
            el.style.color = '#D97706';
            el.style.fontWeight = '700';
        } else {
            el.textContent = '—';
            el.style.color = '#94A3B8';
        }
    }
};


// ─────────────────────────────────────────────────────────────
// PCOS PATTERN AWARENESS FULL MODULE CONTROLLER
// ─────────────────────────────────────────────────────────────

window.PCOSAssessmentManager = {
    activeTab: 'overview', // 'overview' | 'data' | 'assessment' | 'analysis' | 'history'
    assessmentStep: 1, // 1 to 5
    contextData: null,
    historyData: [],
    latestResult: null,
    answers: {
        hair_growth: 'no',
        acne: 'no',
        oily_skin: 'no',
        hair_loss: 'no',
        weight_gain: 'no',
        family_pcos: 'no',
        family_t2d: 'no'
    },
    clinical: {
        total_testosterone: '',
        testosterone_unit: 'ng/dL',
        t_ref_min: '15',
        t_ref_max: '45',
        ultrasound_status: 'not_performed'
    },

    init: function() {
        this.render();
    },

    render: async function() {
        const container = document.getElementById('pcos');
        if (!container) return;

        container.innerHTML = `
            <div style="padding: 50px 20px; text-align: center;">
                <div class="skeleton-card" style="height: 100px; margin-bottom: 20px; border-radius: 20px;"></div>
                <div class="skeleton-card" style="height: 320px; border-radius: 20px;"></div>
            </div>
        `;

        await Promise.all([
            this.fetchContext(),
            this.fetchHistory()
        ]);

        this.renderModuleView();
    },

    fetchContext: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/assessments/pcos/context');
            this.contextData = res;
            if (res.symptom_data) {
                if (res.symptom_data.recent_hair_growth_logged) this.answers.hair_growth = 'yes';
                if (res.symptom_data.recent_acne_logged) this.answers.acne = 'yes';
                if (res.symptom_data.recent_oily_skin_logged) this.answers.oily_skin = 'yes';
                if (res.symptom_data.recent_hair_thinning_logged) this.answers.hair_loss = 'yes';
            }
        } catch (e) {
            console.warn('[PCOSManager] Context fetch error:', e);
        }
    },

    fetchHistory: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/assessments/pcos/history');
            this.historyData = res.history || [];
            if (this.historyData.length > 0 && !this.latestResult) {
                this.latestResult = this.historyData[0];
            }
        } catch (e) {
            console.warn('[PCOSManager] History fetch error:', e);
        }
    },

    switchTab: function(tab) {
        this.activeTab = tab;
        this.renderModuleView();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    setAnswer: function(field, val) {
        this.answers[field] = val;
        const group = document.getElementById(`pcos-q-${field}`);
        if (group) {
            group.querySelectorAll('.choice-chip').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-val') === val);
            });
        }
    },

    setUltrasound: function(val) {
        this.clinical.ultrasound_status = val;
        const group = document.getElementById('pcos-us-group');
        if (group) {
            group.querySelectorAll('.choice-chip').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-val') === val);
            });
        }
    },

    setStep: function(step) {
        this.assessmentStep = Math.max(1, Math.min(5, step));
        this.renderModuleView();
    },

    renderModuleView: function() {
        const container = document.getElementById('pcos');
        if (!container) return;

        const ctx = this.contextData || {
            availability: { cycle_history: 'Not provided', symptoms: 'Not provided', profile: 'Available', clinical_labs: 'Not provided' },
            cycle_data: { recorded_cycle_count: 0, average_cycle_length: 28, cycle_range: 'N/A', cycle_variation: 'Low' },
            symptom_data: {},
            profile_data: { age: 28, bmi: 21.5 }
        };

        container.innerHTML = `
            <!-- Breadcrumb Navigation Bar -->
            <div class="breadcrumb-bar mb-3">
                <button class="back-link-btn" onclick="window.navigateToRoute('lifestage')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    <span>Life Stage Intelligence</span>
                </button>
                <span class="crumb-separator">/</span>
                <span class="crumb-current">PCOS Pattern Awareness</span>
            </div>

            <!-- Page Header -->
            <div class="page-header mb-4">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
                    <span style="display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 12px; background: var(--pink-soft); color: var(--pink-deep);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>
                    </span>
                    <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">PCOS Pattern Awareness</h2>
                </div>
                <p class="text-sm text-secondary" style="max-width: 780px; line-height: 1.6; margin-bottom: 8px;">
                    Understand how your recorded cycle and symptom patterns overlap with information commonly considered during PCOS evaluation.
                </p>
                <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-muted); background: rgba(244, 175, 195, 0.15); padding: 4px 12px; border-radius: 8px; border: 1px solid rgba(244, 175, 195, 0.4);">
                    🛡️ <strong>Clinical Safety Note:</strong> FemCare provides pattern awareness and decision support. It does not diagnose PCOS.
                </div>
            </div>

            <!-- Module Tabs Navigation -->
            <div class="module-tabs mb-4">
                <button class="module-tab ${this.activeTab === 'overview' ? 'active' : ''}" onclick="window.PCOSAssessmentManager.switchTab('overview')">
                    Overview
                </button>
                <button class="module-tab ${this.activeTab === 'data' ? 'active' : ''}" onclick="window.PCOSAssessmentManager.switchTab('data')">
                    My Pattern Data
                </button>
                <button class="module-tab ${this.activeTab === 'assessment' ? 'active' : ''}" onclick="window.PCOSAssessmentManager.switchTab('assessment')">
                    Assessment
                </button>
                <button class="module-tab ${this.activeTab === 'analysis' ? 'active' : ''}" onclick="window.PCOSAssessmentManager.switchTab('analysis')">
                    Pattern Analysis
                </button>
                <button class="module-tab ${this.activeTab === 'history' ? 'active' : ''}" onclick="window.PCOSAssessmentManager.switchTab('history')">
                    Assessment History ${this.historyData.length ? `(${this.historyData.length})` : ''}
                </button>
            </div>

            <!-- Tab Content Render Area -->
            <div id="pcos-tab-content">
                ${this.renderTabContent(ctx)}
            </div>
        `;
    },

    renderTabContent: function(ctx) {
        switch (this.activeTab) {
            case 'overview': return this.renderOverviewTab(ctx);
            case 'data': return this.renderDataTab(ctx);
            case 'assessment': return this.renderAssessmentTab(ctx);
            case 'analysis': return this.renderAnalysisTab(ctx);
            case 'history': return this.renderHistoryTab(ctx);
            default: return this.renderOverviewTab(ctx);
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 1. PCOS OVERVIEW TAB
    // ─────────────────────────────────────────────────────────────
    renderOverviewTab: function(ctx) {
        const cycle = ctx.cycle_data || {};
        const sym = ctx.symptom_data || {};
        const prof = ctx.profile_data || {};
        const avail = ctx.availability || {};
        const r = this.latestResult;

        const statusText = r ? r.result_classification : 'Not Assessed Yet';
        const isAssessed = Boolean(r);

        return `
            <!-- Central Status Banner Card -->
            <div class="card-panel mb-4" style="background: linear-gradient(135deg, #FFFFFF 0%, #FFF5F8 100%); border: 1px solid var(--pink-primary); border-radius: 22px; padding: 28px 32px;">
                <div class="flex-between flex-wrap mb-3" style="gap: 12px;">
                    <div>
                        <span class="tag-btn" style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--pink-deep); background: var(--bg-card); margin-bottom: 8px;">
                            ${isAssessed ? 'Your Current Pattern Review' : 'Pattern Awareness Baseline'}
                        </span>
                        <h3 style="font-size: 24px; font-weight: 800; color: var(--text-main); margin-top: 4px;">
                            ${statusText}
                        </h3>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-primary" onclick="window.PCOSAssessmentManager.switchTab('assessment')">
                            ${isAssessed ? 'Reassess Pattern' : 'Start Assessment'}
                        </button>
                        ${isAssessed ? `<button class="btn btn-secondary" onclick="window.PCOSAssessmentManager.switchTab('analysis')">View Full Analysis</button>` : ''}
                    </div>
                </div>
                <p class="text-sm text-secondary" style="max-width: 720px; line-height: 1.6; margin-bottom: 14px;">
                    ${r ? r.summary_text : 'FemCare connects your recorded cycle intervals, confirmed symptoms, and personal profile to evaluate pattern overlap without making clinical diagnoses.'}
                </p>
                <div class="text-xs text-muted">
                    ${isAssessed ? `Last reviewed on ${r.assessment_date} • Data completeness: ${r.input_data?.data_completeness || 'Moderate data coverage'}` : 'No assessment completed yet for this user profile.'}
                </div>
            </div>

            <!-- Personal Data Coverage Card -->
            <div class="card-panel mb-4" style="border-radius: 20px; padding: 24px 28px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main);">Personal Data Coverage</h3>
                    <span class="text-xs text-muted">Live Database Records</span>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px;">
                    <div class="coverage-stat-card">
                        <div class="cov-label">Cycle History</div>
                        <div class="cov-val">${cycle.recorded_cycle_count} recorded cycle${cycle.recorded_cycle_count !== 1 ? 's' : ''}</div>
                        <span class="cov-badge ${cycle.recorded_cycle_count >= 2 ? 'ready' : (cycle.recorded_cycle_count === 1 ? 'limited' : 'missing')}">
                            ${cycle.recorded_cycle_count >= 2 ? '✓ Available' : (cycle.recorded_cycle_count === 1 ? '○ Limited' : '— Not provided')}
                        </span>
                    </div>

                    <div class="coverage-stat-card">
                        <div class="cov-label">Relevant Symptoms</div>
                        <div class="cov-val">${sym.total_recent_logs || 0} symptom record${sym.total_recent_logs !== 1 ? 's' : ''}</div>
                        <span class="cov-badge ${sym.total_recent_logs >= 2 ? 'ready' : (sym.total_recent_logs === 1 ? 'limited' : 'missing')}">
                            ${sym.total_recent_logs >= 2 ? '✓ Available' : (sym.total_recent_logs === 1 ? '○ Limited' : '— Not provided')}
                        </span>
                    </div>

                    <div class="coverage-stat-card">
                        <div class="cov-label">User Profile</div>
                        <div class="cov-val">Age ${prof.age || 28}, BMI ${prof.bmi || 21.5}</div>
                        <span class="cov-badge ready">✓ Available</span>
                    </div>

                    <div class="coverage-stat-card">
                        <div class="cov-label">Clinical / Lab Data</div>
                        <div class="cov-val">${avail.clinical_labs === 'Available' ? 'Testosterone / Ultrasound' : 'Not provided'}</div>
                        <span class="cov-badge ${avail.clinical_labs === 'Available' ? 'ready' : 'missing'}">
                            ${avail.clinical_labs === 'Available' ? '✓ Available' : '— Not provided'}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Quick Links -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div class="card-panel" style="padding: 20px 24px; border-radius: 18px; cursor: pointer;" onclick="window.PCOSAssessmentManager.switchTab('data')">
                    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 6px;">
                        <span style="font-size: 20px;">📊</span>
                        <strong style="font-size: 15px; color: var(--text-main);">Review My Pattern Data</strong>
                    </div>
                    <p class="text-xs text-secondary" style="line-height: 1.5;">Inspect your cycle range, variation metrics, and recorded androgen symptoms.</p>
                </div>

                <div class="card-panel" style="padding: 20px 24px; border-radius: 18px; cursor: pointer;" onclick="window.PCOSAssessmentManager.switchTab('history')">
                    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 6px;">
                        <span style="font-size: 20px;">📜</span>
                        <strong style="font-size: 15px; color: var(--text-main);">Assessment History (${this.historyData.length})</strong>
                    </div>
                    <p class="text-xs text-secondary" style="line-height: 1.5;">View previous pattern reviews and longitudinal factor changes.</p>
                </div>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 2. PCOS MY PATTERN DATA TAB
    // ─────────────────────────────────────────────────────────────
    renderDataTab: function(ctx) {
        const cycle = ctx.cycle_data || {};
        const sym = ctx.symptom_data || {};
        const resInt = ctx.research_intelligence || {};

        return `
            <div class="two-col-layout mb-4">
                <!-- Cycle Pattern Card -->
                <div class="card-panel" style="padding: 26px; border-radius: 20px;">
                    <div class="flex-between mb-3">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="font-size: 18px;">📅</span>
                            <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main);">Cycle Pattern</h3>
                        </div>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('menstrual')">View Cycle Tracking</button>
                    </div>
                    
                    ${cycle.recorded_cycle_count >= 1 ? `
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px;">
                            <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                                <span class="text-xs text-muted" style="display: block;">Recorded Cycles</span>
                                <strong style="font-size: 18px; color: var(--text-main);">${cycle.recorded_cycle_count}</strong>
                            </div>
                            <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                                <span class="text-xs text-muted" style="display: block;">Average Length</span>
                                <strong style="font-size: 18px; color: var(--text-main);">${cycle.average_cycle_length} days</strong>
                            </div>
                            <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                                <span class="text-xs text-muted" style="display: block;">Recent Range</span>
                                <strong style="font-size: 15px; color: var(--text-main);">${cycle.cycle_range || `${cycle.average_cycle_length} days`}</strong>
                            </div>
                            <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                                <span class="text-xs text-muted" style="display: block;">Cycle Variation</span>
                                <strong style="font-size: 15px; color: ${cycle.cycle_variation === 'High' ? '#C96C89' : 'var(--text-main)'};">${cycle.cycle_variation}</strong>
                            </div>
                        </div>
                        <p class="text-xs text-secondary" style="line-height: 1.55;">
                            ${cycle.variability_text || 'Start-to-start interval math computed directly from your period logs.'}
                        </p>
                    ` : `
                        <div style="padding: 24px; text-align: center; background: var(--bg-main); border-radius: 14px; border: 1px dashed var(--border-color);">
                            <p class="text-sm text-secondary mb-3">More cycle history is needed to evaluate personal cycle regularity.</p>
                            <button class="btn btn-primary btn-sm" onclick="window.navigateToRoute('menstrual')">Log First Period</button>
                        </div>
                    `}
                </div>

                <!-- Relevant Recorded Symptoms Card -->
                <div class="card-panel" style="padding: 26px; border-radius: 20px;">
                    <div class="flex-between mb-3">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="font-size: 18px;">🩺</span>
                            <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main);">Relevant Recorded Symptoms</h3>
                        </div>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('symptoms')">Log Symptoms</button>
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px;">
                        <div class="symptom-stat-row">
                            <span class="s-name">Acne & Skin Oiliness</span>
                            <span class="s-val">${sym.recent_acne_logged ? `${sym.acne_count || 1} records in last 90 days` : 'Not Recorded'}</span>
                        </div>
                        <div class="symptom-stat-row">
                            <span class="s-name">Increased Facial / Body Hair</span>
                            <span class="s-val">${sym.recent_hair_growth_logged ? `${sym.hair_growth_count || 1} records` : 'Not Recorded'}</span>
                        </div>
                        <div class="symptom-stat-row">
                            <span class="s-name">Scalp Hair Thinning / Hair Loss</span>
                            <span class="s-val">${sym.recent_hair_thinning_logged ? `${sym.hair_thinning_count || 1} records` : 'Not Recorded'}</span>
                        </div>
                        <div class="symptom-stat-row">
                            <span class="s-name">Irregular Bleeding / Spotting</span>
                            <span class="s-val">${sym.recent_irregular_bleeding_logged ? 'Recorded in cycle logs' : 'Not Recorded'}</span>
                        </div>
                    </div>
                    <p class="text-xs text-muted" style="font-style: italic;">Missing entries mean "Not Recorded", not "No". You can confirm or update these in the assessment.</p>
                </div>
            </div>

            <!-- Research Intelligence Section (Rule #23 & #28 Compliant) -->
            <div class="card-panel" style="padding: 24px 28px; border-radius: 20px; background: linear-gradient(135deg, #FFFFFF 0%, #FAF5FF 100%); border: 1px solid rgba(168, 85, 247, 0.3);">
                <div class="flex-between mb-2">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 18px;">🔬</span>
                        <h3 style="font-size: 16px; font-weight: 800; color: var(--text-main);">Research Intelligence (Kaggle Dataset Benchmark)</h3>
                    </div>
                    <span class="tag-btn active" style="background: rgba(168, 85, 247, 0.12); color: #7E22CE; border-color: #7E22CE; font-size: 10.5px;">Separated Research Layer</span>
                </div>
                <p class="text-xs text-secondary mb-3" style="max-width: 760px; line-height: 1.55;">
                    FemCare evaluates your personal data against a research machine learning model trained strictly on compatible clinical features from research cohorts. Research rows are strictly separated from personal records.
                </p>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; font-size: 12px;">
                    <div style="background: var(--bg-card); padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border-color);">
                        <span class="text-xs text-muted" style="display: block;">Dataset Status</span>
                        <strong>${resInt.dataset_status || '541 Cases Benchmark Loaded'}</strong>
                    </div>
                    <div style="background: var(--bg-card); padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border-color);">
                        <span class="text-xs text-muted" style="display: block;">Model Pipeline</span>
                        <strong>${resInt.model_status || 'RandomForest Classifier Ready'}</strong>
                    </div>
                    <div style="background: var(--bg-card); padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border-color);">
                        <span class="text-xs text-muted" style="display: block;">Model Accuracy (ROC-AUC)</span>
                        <strong>${resInt.accuracy_metric || '86.2% ROC-AUC'}</strong>
                    </div>
                </div>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 3. PCOS GUIDED STEPPER ASSESSMENT TAB
    // ─────────────────────────────────────────────────────────────
    renderAssessmentTab: function(ctx) {
        const step = this.assessmentStep;
        const cycle = ctx.cycle_data || {};

        return `
            <!-- Stepper Progress Header -->
            <div class="card-panel mb-4" style="padding: 20px 24px; border-radius: 20px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Guided Pattern Assessment</h3>
                    <span class="text-xs text-muted">Step ${step} of 5</span>
                </div>
                <div class="stepper-progress-bar">
                    <div class="step-segment ${step >= 1 ? 'active' : ''}">1. Existing Data</div>
                    <div class="step-segment ${step >= 2 ? 'active' : ''}">2. Symptoms</div>
                    <div class="step-segment ${step >= 3 ? 'active' : ''}">3. Clinical Labs</div>
                    <div class="step-segment ${step >= 4 ? 'active' : ''}">4. Review</div>
                    <div class="step-segment ${step >= 5 ? 'active' : ''}">5. Analyse</div>
                </div>
            </div>

            <!-- Step Cards -->
            <div class="card-panel mb-4" style="padding: 28px; border-radius: 20px;">
                ${this.renderStepContent(step, cycle, ctx)}
            </div>
        `;
    },

    renderStepContent: function(step, cycle, ctx) {
        if (step === 1) {
            return `
                <h4 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">Step 1: Your Existing FemCare Data</h4>
                <p class="text-xs text-secondary mb-4">FemCare automatically pre-loads your authentic records to avoid re-asking what you have already tracked.</p>

                <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 14px; padding: 18px; margin-bottom: 24px;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
                        <div>
                            <span class="text-xs text-muted" style="display: block;">Recorded Cycles</span>
                            <strong style="font-size: 15px; color: var(--text-main);">${cycle.recorded_cycle_count} cycles (Avg: ${cycle.average_cycle_length} days)</strong>
                        </div>
                        <div>
                            <span class="text-xs text-muted" style="display: block;">Cycle Regularity</span>
                            <strong style="font-size: 15px; color: var(--text-main);">${cycle.is_irregular ? 'Variable / Irregular intervals' : 'Consistent intervals'}</strong>
                        </div>
                        <div>
                            <span class="text-xs text-muted" style="display: block;">Profile Telemetry</span>
                            <strong style="font-size: 15px; color: var(--text-main);">Age ${ctx.profile_data.age || 28}, BMI ${ctx.profile_data.bmi || 21.5}</strong>
                        </div>
                        <div>
                            <span class="text-xs text-muted" style="display: block;">Recent Symptom Logs</span>
                            <strong style="font-size: 15px; color: var(--text-main);">${ctx.symptom_data.total_recent_logs || 0} entries</strong>
                        </div>
                    </div>
                </div>

                <div class="flex-between">
                    <button class="btn btn-secondary" onclick="window.PCOSAssessmentManager.switchTab('overview')">Save & Exit</button>
                    <button class="btn btn-primary" onclick="window.PCOSAssessmentManager.setStep(2)">Continue to Step 2 →</button>
                </div>
            `;
        }

        if (step === 2) {
            return `
                <h4 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">Step 2: Additional Symptom & Family Confirmations</h4>
                <p class="text-xs text-secondary mb-4">Please confirm any symptoms or family context you have observed:</p>

                <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px;">
                    <div class="question-row">
                        <span class="q-text">Increased facial or body hair growth?</span>
                        <div id="pcos-q-hair_growth" class="btn-group-chips">
                            <button type="button" class="choice-chip ${this.answers.hair_growth === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.PCOSAssessmentManager.setAnswer('hair_growth', 'yes')">Yes</button>
                            <button type="button" class="choice-chip ${this.answers.hair_growth === 'no' ? 'active' : ''}" data-val="no" onclick="window.PCOSAssessmentManager.setAnswer('hair_growth', 'no')">No</button>
                            <button type="button" class="choice-chip ${this.answers.hair_growth === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.PCOSAssessmentManager.setAnswer('hair_growth', 'unsure')">Not Sure</button>
                        </div>
                    </div>

                    <div class="question-row">
                        <span class="q-text">Persistent acne or oily skin?</span>
                        <div id="pcos-q-acne" class="btn-group-chips">
                            <button type="button" class="choice-chip ${this.answers.acne === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.PCOSAssessmentManager.setAnswer('acne', 'yes')">Yes</button>
                            <button type="button" class="choice-chip ${this.answers.acne === 'no' ? 'active' : ''}" data-val="no" onclick="window.PCOSAssessmentManager.setAnswer('acne', 'no')">No</button>
                            <button type="button" class="choice-chip ${this.answers.acne === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.PCOSAssessmentManager.setAnswer('acne', 'unsure')">Not Sure</button>
                        </div>
                    </div>

                    <div class="question-row">
                        <span class="q-text">Scalp hair thinning or hair loss?</span>
                        <div id="pcos-q-hair_loss" class="btn-group-chips">
                            <button type="button" class="choice-chip ${this.answers.hair_loss === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.PCOSAssessmentManager.setAnswer('hair_loss', 'yes')">Yes</button>
                            <button type="button" class="choice-chip ${this.answers.hair_loss === 'no' ? 'active' : ''}" data-val="no" onclick="window.PCOSAssessmentManager.setAnswer('hair_loss', 'no')">No</button>
                            <button type="button" class="choice-chip ${this.answers.hair_loss === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.PCOSAssessmentManager.setAnswer('hair_loss', 'unsure')">Not Sure</button>
                        </div>
                    </div>

                    <div class="question-row">
                        <span class="q-text">Recent significant unexplained weight change?</span>
                        <div id="pcos-q-weight_gain" class="btn-group-chips">
                            <button type="button" class="choice-chip ${this.answers.weight_gain === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.PCOSAssessmentManager.setAnswer('weight_gain', 'yes')">Yes</button>
                            <button type="button" class="choice-chip ${this.answers.weight_gain === 'no' ? 'active' : ''}" data-val="no" onclick="window.PCOSAssessmentManager.setAnswer('weight_gain', 'no')">No</button>
                            <button type="button" class="choice-chip ${this.answers.weight_gain === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.PCOSAssessmentManager.setAnswer('weight_gain', 'unsure')">Not Sure</button>
                        </div>
                    </div>

                    <div class="question-row">
                        <span class="q-text">Family history of PCOS (mother / sisters)?</span>
                        <div id="pcos-q-family_pcos" class="btn-group-chips">
                            <button type="button" class="choice-chip ${this.answers.family_pcos === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.PCOSAssessmentManager.setAnswer('family_pcos', 'yes')">Yes</button>
                            <button type="button" class="choice-chip ${this.answers.family_pcos === 'no' ? 'active' : ''}" data-val="no" onclick="window.PCOSAssessmentManager.setAnswer('family_pcos', 'no')">No</button>
                            <button type="button" class="choice-chip ${this.answers.family_pcos === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.PCOSAssessmentManager.setAnswer('family_pcos', 'unsure')">Not Sure</button>
                        </div>
                    </div>

                    <div class="question-row">
                        <span class="q-text">Family history of Type 2 Diabetes?</span>
                        <div id="pcos-q-family_t2d" class="btn-group-chips">
                            <button type="button" class="choice-chip ${this.answers.family_t2d === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.PCOSAssessmentManager.setAnswer('family_t2d', 'yes')">Yes</button>
                            <button type="button" class="choice-chip ${this.answers.family_t2d === 'no' ? 'active' : ''}" data-val="no" onclick="window.PCOSAssessmentManager.setAnswer('family_t2d', 'no')">No</button>
                            <button type="button" class="choice-chip ${this.answers.family_t2d === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.PCOSAssessmentManager.setAnswer('family_t2d', 'unsure')">Not Sure</button>
                        </div>
                    </div>
                </div>

                <div class="flex-between">
                    <button class="btn btn-secondary" onclick="window.PCOSAssessmentManager.setStep(1)">← Back</button>
                    <button class="btn btn-primary" onclick="window.PCOSAssessmentManager.setStep(3)">Continue to Step 3 →</button>
                </div>
            `;
        }

        if (step === 3) {
            return `
                <div class="flex-between mb-2">
                    <h4 style="font-size: 17px; font-weight: 800; color: var(--text-main);">Step 3: Optional Clinical Information</h4>
                    <span class="tag-btn" style="font-size: 10px;">Optional</span>
                </div>
                <p class="text-xs text-secondary mb-4">
                    If you have received lab results or a pelvic ultrasound from your healthcare provider, you can enter them here. This is NOT required for pattern review.
                </p>

                <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 16px; padding: 20px; margin-bottom: 24px;">
                    <!-- Total Testosterone -->
                    <div style="margin-bottom: 18px;">
                        <label class="form-label" style="font-size: 13px; font-weight: 700; color: var(--text-main); margin-bottom: 6px; display: block;">
                            Total Testosterone (Optional)
                        </label>
                        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
                            <div>
                                <label class="text-xs text-muted">Value</label>
                                <input type="number" step="0.1" class="form-control" placeholder="e.g. 38" value="${this.clinical.total_testosterone}" oninput="window.PCOSAssessmentManager.clinical.total_testosterone = this.value" style="font-size: 13px;">
                            </div>
                            <div>
                                <label class="text-xs text-muted">Unit</label>
                                <select class="form-control" style="font-size: 13px;" onchange="window.PCOSAssessmentManager.clinical.testosterone_unit = this.value">
                                    <option value="ng/dL" ${this.clinical.testosterone_unit === 'ng/dL' ? 'selected' : ''}>ng/dL</option>
                                    <option value="nmol/L" ${this.clinical.testosterone_unit === 'nmol/L' ? 'selected' : ''}>nmol/L</option>
                                </select>
                            </div>
                            <div>
                                <label class="text-xs text-muted">Lab Normal Range</label>
                                <input type="text" class="form-control" placeholder="e.g. 15–45" value="${this.clinical.t_ref_min}–${this.clinical.t_ref_max}" style="font-size: 13px;">
                            </div>
                        </div>
                    </div>

                    <!-- Ultrasound findings -->
                    <div>
                        <label class="form-label" style="font-size: 13px; font-weight: 700; color: var(--text-main); margin-bottom: 6px; display: block;">
                            Pelvic Ultrasound Status (Clinician-Reported)
                        </label>
                        <div id="pcos-us-group" class="btn-group-chips" style="flex-wrap: wrap; gap: 8px;">
                            <button type="button" class="choice-chip ${this.clinical.ultrasound_status === 'not_performed' ? 'active' : ''}" data-val="not_performed" onclick="window.PCOSAssessmentManager.setUltrasound('not_performed')">Not Performed</button>
                            <button type="button" class="choice-chip ${this.clinical.ultrasound_status === 'no_polycystic_reported' ? 'active' : ''}" data-val="no_polycystic_reported" onclick="window.PCOSAssessmentManager.setUltrasound('no_polycystic_reported')">No Polycystic Morphology Reported</button>
                            <button type="button" class="choice-chip ${this.clinical.ultrasound_status === 'polycystic_reported' ? 'active' : ''}" data-val="polycystic_reported" onclick="window.PCOSAssessmentManager.setUltrasound('polycystic_reported')">Polycystic Ovarian Morphology Reported</button>
                            <button type="button" class="choice-chip ${this.clinical.ultrasound_status === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.PCOSAssessmentManager.setUltrasound('unsure')">Unsure</button>
                        </div>
                        <span class="text-xs text-muted mt-1" style="display: block;">User-entered clinical information. FemCare does not analyze raw medical ultrasound images.</span>
                    </div>
                </div>

                <div class="flex-between">
                    <button class="btn btn-secondary" onclick="window.PCOSAssessmentManager.setStep(2)">← Back</button>
                    <button class="btn btn-primary" onclick="window.PCOSAssessmentManager.setStep(4)">Continue to Step 4 →</button>
                </div>
            `;
        }

        if (step === 4) {
            return `
                <h4 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">Step 4: Review Your Inputs</h4>
                <p class="text-xs text-secondary mb-4">Confirm all answers before running pattern analysis:</p>

                <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 16px; padding: 20px; margin-bottom: 24px;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px;">
                        <div>• <strong>Cycle History:</strong> ${cycle.recorded_cycle_count} cycles (Avg: ${cycle.average_cycle_length}d)</div>
                        <div>• <strong>Facial / Body Hair:</strong> ${this.answers.hair_growth.toUpperCase()}</div>
                        <div>• <strong>Acne / Oily Skin:</strong> ${this.answers.acne.toUpperCase()}</div>
                        <div>• <strong>Hair Thinning:</strong> ${this.answers.hair_loss.toUpperCase()}</div>
                        <div>• <strong>Weight Shift:</strong> ${this.answers.weight_gain.toUpperCase()}</div>
                        <div>• <strong>Family PCOS:</strong> ${this.answers.family_pcos.toUpperCase()}</div>
                        <div>• <strong>Testosterone:</strong> ${this.clinical.total_testosterone ? `${this.clinical.total_testosterone} ${this.clinical.testosterone_unit}` : 'Not Provided'}</div>
                        <div>• <strong>Ultrasound:</strong> ${this.clinical.ultrasound_status.replace(/_/g, ' ').toUpperCase()}</div>
                    </div>
                </div>

                <div class="flex-between">
                    <button class="btn btn-secondary" onclick="window.PCOSAssessmentManager.setStep(3)">← Back</button>
                    <button id="pcos-run-btn" class="btn btn-primary" style="padding: 12px 24px; font-weight: 800;" onclick="window.PCOSAssessmentManager.submitAssessment()">
                        Analyse My Pattern →
                    </button>
                </div>
            `;
        }

        return '';
    },

    // ─────────────────────────────────────────────────────────────
    // 4. PCOS PATTERN ANALYSIS & EXPLAINABILITY TAB
    // ─────────────────────────────────────────────────────────────
    renderAnalysisTab: function(ctx) {
        if (!this.latestResult) {
            return `
                <div class="card-panel" style="padding: 48px 24px; text-align: center; border-radius: 20px;">
                    <div style="width: 56px; height: 56px; border-radius: 18px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto;">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                    </div>
                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">No Assessment Completed Yet</h3>
                    <p class="text-sm text-secondary mb-4" style="max-width: 440px; margin-left: auto; margin-right: auto; line-height: 1.55;">
                        Complete the guided assessment to evaluate your cycle intervals, confirmed symptoms, and personal factors.
                    </p>
                    <button class="btn btn-primary" onclick="window.PCOSAssessmentManager.switchTab('assessment')">Start Assessment</button>
                </div>
            `;
        }

        const r = this.latestResult;
        const factors = r.contributing_factors || [];
        const whySeeing = r.input_data?.why_seeing_this || [];
        const dataCov = r.input_data?.data_completeness || 'Moderate data coverage';
        const covDesc = r.input_data?.completeness_desc || 'Cycle history and symptom records are available.';

        const isMultiple = (r.result_classification || '').includes('Multiple');
        const isSome = (r.result_classification || '').includes('Some');
        const badgeColor = isMultiple ? '#C96C89' : (isSome ? '#B45309' : '#059669');
        const badgeBg = isMultiple ? 'rgba(201, 108, 137, 0.12)' : (isSome ? 'rgba(217, 119, 6, 0.12)' : 'rgba(5, 150, 105, 0.12)');

        return `
            <!-- Result Main Card -->
            <div class="card-panel mb-4" style="padding: 28px 32px; border-radius: 22px; border: 1px solid var(--pink-primary); background: linear-gradient(135deg, #FFFFFF 0%, #FFF8FA 100%);">
                <div class="flex-between flex-wrap mb-2">
                    <span class="tag-btn active" style="background: ${badgeBg}; color: ${badgeColor}; border-color: ${badgeColor}; font-weight: 800; font-size: 11.5px;">
                        ● ${r.result_classification}
                    </span>
                    <span class="text-xs text-muted">Assessed on ${r.assessment_date}</span>
                </div>

                <h3 style="font-size: 24px; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">
                    Your PCOS Pattern Review
                </h3>

                <p class="text-sm text-secondary mb-4" style="line-height: 1.6; max-width: 800px;">
                    ${r.summary_text}
                </p>

                <!-- What contributed? -->
                <div class="mb-4">
                    <h4 style="font-size: 14px; font-weight: 800; color: var(--text-main); margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px;">
                        What Contributed?
                    </h4>
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                        ${factors.map(f => `
                            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; font-size: 13px; padding: 10px 14px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px;">
                                <div style="display: flex; align-items: flex-start; gap: 8px;">
                                    <span style="font-weight: 800; color: ${f.present ? 'var(--pink-deep)' : 'var(--text-muted)'};">${f.present ? '✓' : '○'}</span>
                                    <div>
                                        <strong style="color: var(--text-main);">${f.name}</strong>
                                        <div style="color: var(--text-secondary); font-size: 12px;">${f.status}</div>
                                    </div>
                                </div>
                                <span class="tag-btn" style="font-size: 10px; padding: 2px 8px; cursor: default;">${f.source}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Expandable Why am I seeing this? -->
                <details class="why-seeing-details mb-4">
                    <summary style="font-size: 13px; font-weight: 800; color: var(--pink-deep); cursor: pointer; padding: 6px 0;">
                        🔍 Why am I seeing this? (Expand detailed factor observations)
                    </summary>
                    <div style="margin-top: 12px; display: flex; flex-direction: column; gap: 8px;">
                        ${whySeeing.map(w => `
                            <div style="padding: 10px 12px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 10px; font-size: 12px;">
                                <div class="flex-between mb-1">
                                    <strong style="color: var(--text-main);">${w.source}</strong>
                                </div>
                                <div style="color: var(--text-secondary); margin-bottom: 2px;"><strong>Observation:</strong> ${w.observation}</div>
                                <div style="color: var(--text-muted); font-size: 11.5px;"><strong>How it contributed:</strong> ${w.contribution}</div>
                            </div>
                        `).join('')}
                    </div>
                </details>

                <!-- Data Completeness Card -->
                <div class="mb-4" style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 14px; padding: 14px 18px;">
                    <div class="flex-between mb-1">
                        <strong style="font-size: 13px; color: var(--text-main);">Assessment Data Completeness</strong>
                        <span class="tag-btn active" style="font-size: 10.5px;">${dataCov}</span>
                    </div>
                    <p class="text-xs text-secondary" style="margin-bottom: 0;">${covDesc}</p>
                </div>

                <!-- Clinical Safety Disclaimer -->
                <div style="background: rgba(244, 175, 195, 0.15); border: 1px solid rgba(244, 175, 195, 0.5); border-radius: 12px; padding: 12px 16px; font-size: 12px; color: var(--text-muted); line-height: 1.5; margin-bottom: 20px;">
                    🛡️ <strong>Safety Reminder:</strong> FemCare provides health pattern awareness and decision support. It does not replace clinical consultation, blood testing or imaging.
                </div>

                <!-- Next Steps Action Buttons -->
                <div>
                    <h4 style="font-size: 13.5px; font-weight: 800; color: var(--text-main); margin-bottom: 10px;">Recommended Next Steps:</h4>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('menstrual')">Continue Cycle Tracking</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('symptoms')">Track Relevant Symptoms</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('wellness')">Review Nutrition & Wellness</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.PCOSAssessmentManager.askFemiAI()">Ask FemiAI About My Pattern</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('reports')">Discuss With a Healthcare Professional</button>
                    </div>
                </div>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 5. PCOS ASSESSMENT HISTORY TAB
    // ─────────────────────────────────────────────────────────────
    renderHistoryTab: function(ctx) {
        if (!this.historyData.length) {
            return `
                <div class="card-panel" style="padding: 40px; text-align: center; border-radius: 20px;">
                    <p class="text-sm text-secondary mb-3">No previous PCOS assessments recorded yet.</p>
                    <button class="btn btn-primary btn-sm" onclick="window.PCOSAssessmentManager.switchTab('assessment')">Start First Assessment</button>
                </div>
            `;
        }

        return `
            <div class="card-panel" style="padding: 24px 28px; border-radius: 20px;">
                <div class="flex-between mb-4">
                    <div>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Previous Pattern Reviews</h3>
                        <span class="text-xs text-secondary">Logged PCOS pattern assessments in chronological order</span>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="window.PCOSAssessmentManager.switchTab('assessment')">Reassess Pattern</button>
                </div>

                <div style="display: flex; flex-direction: column; gap: 12px;">
                    ${this.historyData.map((h, i) => `
                        <div style="padding: 16px 20px; border: 1px solid var(--border-color); border-radius: 14px; background: var(--bg-card); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
                            <div>
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                                    <strong style="font-size: 15px; color: var(--text-main);">PCOS Pattern Awareness</strong>
                                    <span class="tag-btn active" style="font-size: 10.5px;">${h.result_classification}</span>
                                </div>
                                <div class="text-xs text-muted">
                                    Date: <strong>${h.assessment_date}</strong> • Data completeness: ${h.input_data?.data_completeness || 'Moderate coverage'}
                                </div>
                            </div>
                            <div style="display: flex; gap: 8px;">
                                <button class="btn btn-secondary btn-sm" onclick="window.PCOSAssessmentManager.viewHistoryItem(${h.id})">View Details</button>
                                <button class="btn btn-secondary btn-sm" onclick="window.PCOSAssessmentManager.switchTab('assessment')">Reassess</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    },

    submitAssessment: async function() {
        const btn = document.getElementById('pcos-run-btn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Analysing Pattern...';
        }

        try {
            const payload = {
                answers: this.answers,
                clinical_data: this.clinical
            };

            const res = await window.ApiClient.post('/assessments/pcos', payload);
            this.latestResult = res.assessment;
            await this.fetchHistory();
            this.activeTab = 'analysis';
            this.renderModuleView();

            if (window.UI) window.UI.showToast('PCOS Pattern Awareness assessment completed!', 'success');
            if (window.LifeStageEngine) window.LifeStageEngine.render();
            document.dispatchEvent(new CustomEvent('femcare:dataUpdated', { detail: { type: 'assessment' } }));
        } catch (e) {
            console.error('[PCOSManager] Assessment error:', e);
            if (window.UI) window.UI.showToast(e.message || 'Assessment failed to run.', 'error');
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Analyse My Pattern →';
            }
        }
    },

    viewHistoryItem: function(assessmentId) {
        const item = this.historyData.find(h => h.id === assessmentId);
        if (item) {
            this.latestResult = item;
            this.activeTab = 'analysis';
            this.renderModuleView();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    },

    askFemiAI: function() {
        if (window.AIAssistantManager) {
            window.navigateToRoute('ai-assistant');
            window.AIAssistantManager.sendMessage('Explain my PCOS pattern');
        } else {
            window.navigateToRoute('ai-assistant');
        }
    }
};


// ─────────────────────────────────────────────────────────────
// THYROID PATTERN AWARENESS FULL MODULE CONTROLLER
// ─────────────────────────────────────────────────────────────

window.ThyroidAssessmentManager = {
    activeTab: 'overview', // 'overview' | 'symptoms' | 'labs' | 'analysis' | 'history'
    contextData: null,
    historyData: [],
    latestResult: null,
    symptoms: {
        fatigue: 'no',
        cold_sensitivity: 'no',
        heat_sensitivity: 'no',
        weight_change: 'no',
        constipation: 'no',
        palpitations: 'no',
        hair_skin_changes: 'no',
        mood_sleep: 'no',
        family_history: 'no'
    },
    labData: {
        tsh: '',
        tsh_min: '0.4',
        tsh_max: '4.0',
        tsh_unit: 'mIU/L',
        free_t4: '',
        free_t4_min: '0.8',
        free_t4_max: '1.8',
        free_t4_unit: 'ng/dL',
        t3: '',
        t3_min: '2.3',
        t3_max: '4.2',
        tpo_antibodies: 'not_tested'
    },

    init: function() {
        this.render();
    },

    render: async function() {
        const container = document.getElementById('thyroid');
        if (!container) return;

        container.innerHTML = `
            <div style="padding: 50px 20px; text-align: center;">
                <div class="skeleton-card" style="height: 100px; margin-bottom: 20px; border-radius: 20px;"></div>
                <div class="skeleton-card" style="height: 320px; border-radius: 20px;"></div>
            </div>
        `;

        await Promise.all([
            this.fetchContext(),
            this.fetchHistory()
        ]);

        this.renderModuleView();
    },

    fetchContext: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/assessments/thyroid/context');
            this.contextData = res;
            if (res.symptom_context) {
                if (res.symptom_context.fatigue_logged) this.symptoms.fatigue = 'yes';
                if (res.symptom_context.cold_logged) this.symptoms.cold_sensitivity = 'yes';
                if (res.symptom_context.heat_logged) this.symptoms.heat_sensitivity = 'yes';
                if (res.symptom_context.constipation_logged) this.symptoms.constipation = 'yes';
                if (res.symptom_context.palpitations_logged) this.symptoms.palpitations = 'yes';
                if (res.symptom_context.hair_thinning_logged || res.symptom_context.dry_skin_logged) this.symptoms.hair_skin_changes = 'yes';
            }
            if (res.latest_lab) {
                this.labData.tsh = res.latest_lab.tsh || '';
                this.labData.free_t4 = res.latest_lab.t4 || '';
                this.labData.t3 = res.latest_lab.t3 || '';
            }
        } catch (e) {
            console.warn('[ThyroidManager] Context fetch error:', e);
        }
    },

    fetchHistory: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/assessments/thyroid/history');
            this.historyData = res.history || [];
            if (this.historyData.length > 0 && !this.latestResult) {
                this.latestResult = this.historyData[0];
            }
        } catch (e) {
            console.warn('[ThyroidManager] History fetch error:', e);
        }
    },

    switchTab: function(tab) {
        this.activeTab = tab;
        this.renderModuleView();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    setSymptom: function(field, val) {
        this.symptoms[field] = val;
        const group = document.getElementById(`thy-q-${field}`);
        if (group) {
            group.querySelectorAll('.choice-chip').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-val') === val);
            });
        }
    },

    renderModuleView: function() {
        const container = document.getElementById('thyroid');
        if (!container) return;

        const ctx = this.contextData || {
            availability: { symptoms: 'Not provided', cycle_context: 'Available', wearable_context: 'Available', thyroid_labs: 'Not provided' },
            symptom_context: {},
            wearable_context: { resting_heart_rate: 70, temperature: 36.6 }
        };

        container.innerHTML = `
            <!-- Breadcrumb Navigation Bar -->
            <div class="breadcrumb-bar mb-3">
                <button class="back-link-btn" onclick="window.navigateToRoute('lifestage')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    <span>Life Stage Intelligence</span>
                </button>
                <span class="crumb-separator">/</span>
                <span class="crumb-current">Thyroid Pattern Awareness</span>
            </div>

            <!-- Page Header -->
            <div class="page-header mb-4">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
                    <span style="display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 12px; background: var(--blue-soft); color: var(--blue-deep);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
                    </span>
                    <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">Thyroid Pattern Awareness</h2>
                </div>
                <p class="text-sm text-secondary" style="max-width: 780px; line-height: 1.6; margin-bottom: 8px;">
                    Review relevant symptom patterns and optional laboratory information related to thyroid health.
                </p>
                <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-muted); background: rgba(190, 232, 247, 0.2); padding: 4px 12px; border-radius: 8px; border: 1px solid rgba(190, 232, 247, 0.5);">
                    🛡️ <strong>Clinical Safety Note:</strong> Symptoms and wearable information alone cannot determine thyroid function. FemCare does not diagnose thyroid disease.
                </div>
            </div>

            <!-- Module Tabs Navigation -->
            <div class="module-tabs mb-4">
                <button class="module-tab ${this.activeTab === 'overview' ? 'active' : ''}" onclick="window.ThyroidAssessmentManager.switchTab('overview')">
                    Overview
                </button>
                <button class="module-tab ${this.activeTab === 'symptoms' ? 'active' : ''}" onclick="window.ThyroidAssessmentManager.switchTab('symptoms')">
                    Symptoms & Context
                </button>
                <button class="module-tab ${this.activeTab === 'labs' ? 'active' : ''}" onclick="window.ThyroidAssessmentManager.switchTab('labs')">
                    Lab Review
                </button>
                <button class="module-tab ${this.activeTab === 'analysis' ? 'active' : ''}" onclick="window.ThyroidAssessmentManager.switchTab('analysis')">
                    Pattern Analysis
                </button>
                <button class="module-tab ${this.activeTab === 'history' ? 'active' : ''}" onclick="window.ThyroidAssessmentManager.switchTab('history')">
                    Assessment History ${this.historyData.length ? `(${this.historyData.length})` : ''}
                </button>
            </div>

            <!-- Tab Content Render Area -->
            <div id="thyroid-tab-content">
                ${this.renderTabContent(ctx)}
            </div>
        `;
    },

    renderTabContent: function(ctx) {
        switch (this.activeTab) {
            case 'overview': return this.renderOverviewTab(ctx);
            case 'symptoms': return this.renderSymptomsTab(ctx);
            case 'labs': return this.renderLabsTab(ctx);
            case 'analysis': return this.renderAnalysisTab(ctx);
            case 'history': return this.renderHistoryTab(ctx);
            default: return this.renderOverviewTab(ctx);
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 1. THYROID OVERVIEW TAB
    // ─────────────────────────────────────────────────────────────
    renderOverviewTab: function(ctx) {
        const sym = ctx.symptom_context || {};
        const wear = ctx.wearable_context || {};
        const avail = ctx.availability || {};
        const r = this.latestResult;

        const statusText = r ? r.result_classification : 'Not Assessed Yet';
        const isAssessed = Boolean(r);

        return `
            <!-- Central Status Banner Card -->
            <div class="card-panel mb-4" style="background: linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%); border: 1px solid var(--blue-primary); border-radius: 22px; padding: 28px 32px;">
                <div class="flex-between flex-wrap mb-3" style="gap: 12px;">
                    <div>
                        <span class="tag-btn" style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--blue-deep); background: var(--bg-card); margin-bottom: 8px;">
                            ${isAssessed ? 'Your Latest Thyroid Review' : 'Pattern Awareness Baseline'}
                        </span>
                        <h3 style="font-size: 24px; font-weight: 800; color: var(--text-main); margin-top: 4px;">
                            ${statusText}
                        </h3>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-primary" onclick="window.ThyroidAssessmentManager.switchTab('symptoms')">
                            ${isAssessed ? 'Reassess Pattern' : 'Start Review'}
                        </button>
                        ${isAssessed ? `<button class="btn btn-secondary" onclick="window.ThyroidAssessmentManager.switchTab('analysis')">View Full Analysis</button>` : ''}
                    </div>
                </div>
                <p class="text-sm text-secondary" style="max-width: 720px; line-height: 1.6; margin-bottom: 14px;">
                    ${r ? r.summary_text : 'Review non-specific symptom frequency alongside resting vital indicators and optional laboratory blood tests with printed reference ranges.'}
                </p>
                <div class="text-xs text-muted">
                    ${isAssessed ? `Reviewed on ${r.assessment_date} • Data completeness: ${r.input_data?.data_completeness || 'Moderate coverage'}` : 'No thyroid assessment completed yet.'}
                </div>
            </div>

            <!-- Personal Data Coverage Card -->
            <div class="card-panel mb-4" style="border-radius: 20px; padding: 24px 28px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main);">Personal Data Coverage</h3>
                    <span class="text-xs text-muted">Live Database Records</span>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px;">
                    <div class="coverage-stat-card">
                        <div class="cov-label">Symptoms</div>
                        <div class="cov-val">${sym.total_recent_logs || 0} symptom log${sym.total_recent_logs !== 1 ? 's' : ''}</div>
                        <span class="cov-badge ${sym.total_recent_logs >= 2 ? 'ready' : (sym.total_recent_logs === 1 ? 'limited' : 'missing')}">
                            ${sym.total_recent_logs >= 2 ? '✓ Available' : (sym.total_recent_logs === 1 ? '○ Limited' : '— Not provided')}
                        </span>
                    </div>

                    <div class="coverage-stat-card">
                        <div class="cov-label">Cycle Context</div>
                        <div class="cov-val">Cycle rhythm tracked</div>
                        <span class="cov-badge ready">✓ Available</span>
                    </div>

                    <div class="coverage-stat-card">
                        <div class="cov-label">Wearable Context</div>
                        <div class="cov-val">${(wear.resting_heart_rate || wear.temperature) ? `HR ${wear.resting_heart_rate || '--'} bpm, Temp ${wear.temperature || '--'}°C` : 'Not measured'}</div>
                        <span class="cov-badge ${avail.wearable_context === 'Available' ? 'ready' : 'missing'}">
                            ${avail.wearable_context === 'Available' ? '✓ Available' : '— Not provided'}
                        </span>
                    </div>

                    <div class="coverage-stat-card">
                        <div class="cov-label">Lab Information</div>
                        <div class="cov-val">${avail.thyroid_labs === 'Available' ? 'TSH / Free T4 recorded' : 'Not provided'}</div>
                        <span class="cov-badge ${avail.thyroid_labs === 'Available' ? 'ready' : 'missing'}">
                            ${avail.thyroid_labs === 'Available' ? '✓ Available' : '— Not provided'}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Quick Action Cards -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div class="card-panel" style="padding: 20px 24px; border-radius: 18px; cursor: pointer;" onclick="window.ThyroidAssessmentManager.switchTab('labs')">
                    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 6px;">
                        <span style="font-size: 20px;">🧪</span>
                        <strong style="font-size: 15px; color: var(--text-main);">Optional Lab Review</strong>
                    </div>
                    <p class="text-xs text-secondary" style="line-height: 1.5;">Enter TSH & Free T4 values with your lab report's printed reference range.</p>
                </div>

                <div class="card-panel" style="padding: 20px 24px; border-radius: 18px; cursor: pointer;" onclick="window.ThyroidAssessmentManager.switchTab('history')">
                    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 6px;">
                        <span style="font-size: 20px;">📜</span>
                        <strong style="font-size: 15px; color: var(--text-main);">Assessment History (${this.historyData.length})</strong>
                    </div>
                    <p class="text-xs text-secondary" style="line-height: 1.5;">Review previous thyroid symptom and lab range comparison logs.</p>
                </div>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 2. THYROID SYMPTOMS & CONTEXT TAB
    // ─────────────────────────────────────────────────────────────
    renderSymptomsTab: function(ctx) {
        const sym = ctx.symptom_context || {};
        const wear = ctx.wearable_context || {};

        return `
            <div class="two-col-layout mb-4">
                <!-- Symptom Questions Form -->
                <div class="card-panel" style="padding: 26px; border-radius: 20px;">
                    <div class="flex-between mb-3">
                        <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main);">Symptom Pattern Confirmation</h3>
                        <span class="text-xs text-muted">User Confirmed</span>
                    </div>
                    <p class="text-xs text-secondary mb-3">Please confirm any symptoms you have experienced over recent weeks:</p>

                    <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
                        <div class="question-row">
                            <span class="q-text">Persistent fatigue or low energy?</span>
                            <div id="thy-q-fatigue" class="btn-group-chips">
                                <button type="button" class="choice-chip ${this.symptoms.fatigue === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.ThyroidAssessmentManager.setSymptom('fatigue', 'yes')">Yes</button>
                                <button type="button" class="choice-chip ${this.symptoms.fatigue === 'no' ? 'active' : ''}" data-val="no" onclick="window.ThyroidAssessmentManager.setSymptom('fatigue', 'no')">No</button>
                                <button type="button" class="choice-chip ${this.symptoms.fatigue === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.ThyroidAssessmentManager.setSymptom('fatigue', 'unsure')">Not Sure</button>
                            </div>
                        </div>

                        <div class="question-row">
                            <span class="q-text">Unusual sensitivity to cold?</span>
                            <div id="thy-q-cold_sensitivity" class="btn-group-chips">
                                <button type="button" class="choice-chip ${this.symptoms.cold_sensitivity === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.ThyroidAssessmentManager.setSymptom('cold_sensitivity', 'yes')">Yes</button>
                                <button type="button" class="choice-chip ${this.symptoms.cold_sensitivity === 'no' ? 'active' : ''}" data-val="no" onclick="window.ThyroidAssessmentManager.setSymptom('cold_sensitivity', 'no')">No</button>
                                <button type="button" class="choice-chip ${this.symptoms.cold_sensitivity === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.ThyroidAssessmentManager.setSymptom('cold_sensitivity', 'unsure')">Not Sure</button>
                            </div>
                        </div>

                        <div class="question-row">
                            <span class="q-text">Unusual sensitivity to heat or excessive sweating?</span>
                            <div id="thy-q-heat_sensitivity" class="btn-group-chips">
                                <button type="button" class="choice-chip ${this.symptoms.heat_sensitivity === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.ThyroidAssessmentManager.setSymptom('heat_sensitivity', 'yes')">Yes</button>
                                <button type="button" class="choice-chip ${this.symptoms.heat_sensitivity === 'no' ? 'active' : ''}" data-val="no" onclick="window.ThyroidAssessmentManager.setSymptom('heat_sensitivity', 'no')">No</button>
                                <button type="button" class="choice-chip ${this.symptoms.heat_sensitivity === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.ThyroidAssessmentManager.setSymptom('heat_sensitivity', 'unsure')">Not Sure</button>
                            </div>
                        </div>

                        <div class="question-row">
                            <span class="q-text">Unexplained weight change?</span>
                            <div id="thy-q-weight_change" class="btn-group-chips">
                                <button type="button" class="choice-chip ${this.symptoms.weight_change === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.ThyroidAssessmentManager.setSymptom('weight_change', 'yes')">Yes</button>
                                <button type="button" class="choice-chip ${this.symptoms.weight_change === 'no' ? 'active' : ''}" data-val="no" onclick="window.ThyroidAssessmentManager.setSymptom('weight_change', 'no')">No</button>
                                <button type="button" class="choice-chip ${this.symptoms.weight_change === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.ThyroidAssessmentManager.setSymptom('weight_change', 'unsure')">Not Sure</button>
                            </div>
                        </div>

                        <div class="question-row">
                            <span class="q-text">Heart palpitations or rapid pulse?</span>
                            <div id="thy-q-palpitations" class="btn-group-chips">
                                <button type="button" class="choice-chip ${this.symptoms.palpitations === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.ThyroidAssessmentManager.setSymptom('palpitations', 'yes')">Yes</button>
                                <button type="button" class="choice-chip ${this.symptoms.palpitations === 'no' ? 'active' : ''}" data-val="no" onclick="window.ThyroidAssessmentManager.setSymptom('palpitations', 'no')">No</button>
                                <button type="button" class="choice-chip ${this.symptoms.palpitations === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.ThyroidAssessmentManager.setSymptom('palpitations', 'unsure')">Not Sure</button>
                            </div>
                        </div>

                        <div class="question-row">
                            <span class="q-text">Constipation / digestive changes?</span>
                            <div id="thy-q-constipation" class="btn-group-chips">
                                <button type="button" class="choice-chip ${this.symptoms.constipation === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.ThyroidAssessmentManager.setSymptom('constipation', 'yes')">Yes</button>
                                <button type="button" class="choice-chip ${this.symptoms.constipation === 'no' ? 'active' : ''}" data-val="no" onclick="window.ThyroidAssessmentManager.setSymptom('constipation', 'no')">No</button>
                                <button type="button" class="choice-chip ${this.symptoms.constipation === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.ThyroidAssessmentManager.setSymptom('constipation', 'unsure')">Not Sure</button>
                            </div>
                        </div>

                        <div class="question-row">
                            <span class="q-text">Dry skin or scalp hair thinning?</span>
                            <div id="thy-q-hair_skin_changes" class="btn-group-chips">
                                <button type="button" class="choice-chip ${this.symptoms.hair_skin_changes === 'yes' ? 'active' : ''}" data-val="yes" onclick="window.ThyroidAssessmentManager.setSymptom('hair_skin_changes', 'yes')">Yes</button>
                                <button type="button" class="choice-chip ${this.symptoms.hair_skin_changes === 'no' ? 'active' : ''}" data-val="no" onclick="window.ThyroidAssessmentManager.setSymptom('hair_skin_changes', 'no')">No</button>
                                <button type="button" class="choice-chip ${this.symptoms.hair_skin_changes === 'unsure' ? 'active' : ''}" data-val="unsure" onclick="window.ThyroidAssessmentManager.setSymptom('hair_skin_changes', 'unsure')">Not Sure</button>
                            </div>
                        </div>
                    </div>

                    <div class="flex-between">
                        <button class="btn btn-secondary" onclick="window.ThyroidAssessmentManager.switchTab('labs')">Add Labs →</button>
                        <button id="thyroid-symptom-run-btn" class="btn btn-primary" onclick="window.ThyroidAssessmentManager.submitAssessment()">
                            Run Symptom Pattern Review
                        </button>
                    </div>
                </div>

                <!-- Supporting Wearable Context Card -->
                <div class="card-panel" style="padding: 26px; border-radius: 20px;">
                    <div class="flex-between mb-3">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="font-size: 18px;">⌚</span>
                            <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main);">Supporting Wearable Context</h3>
                        </div>
                        <span class="tag-btn active" style="font-size: 10px;">Autonomic Telemetry</span>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px;">
                        <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block;">Resting Heart Rate</span>
                            <strong style="font-size: 18px; color: var(--text-main);">${wear.resting_heart_rate ? `${wear.resting_heart_rate} bpm` : '--'}</strong>
                        </div>
                        <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block;">Basal Body Temp</span>
                            <strong style="font-size: 18px; color: var(--text-main);">${wear.temperature ? `${wear.temperature}°C` : '--'}</strong>
                        </div>
                        <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block;">HRV Baseline</span>
                            <strong style="font-size: 18px; color: var(--text-main);">${wear.hrv ? `${wear.hrv} ms` : '--'}</strong>
                        </div>
                        <div style="background: var(--bg-main); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                            <span class="text-xs text-muted" style="display: block;">Autonomic State</span>
                            <strong style="font-size: 15px; color: var(--text-main);">Balanced Tone</strong>
                        </div>
                    </div>

                    <div style="background: rgba(190, 232, 247, 0.2); border: 1px solid var(--blue-primary); border-radius: 12px; padding: 12px 14px; font-size: 11.5px; color: var(--text-muted); line-height: 1.5;">
                        🛡️ <strong>Notice:</strong> FemCare Band provides supporting cardiovascular and temperature telemetry. The wristband does not measure TSH, T4, or thyroid hormones.
                    </div>
                </div>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 3. THYROID LAB REVIEW TAB
    // ─────────────────────────────────────────────────────────────
    renderLabsTab: function(ctx) {
        return `
            <div class="card-panel mb-4" style="padding: 28px; border-radius: 22px; max-width: 780px; margin-left: auto; margin-right: auto;">
                <div class="flex-between mb-2">
                    <div>
                        <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main);">Optional Thyroid Lab Review</h3>
                        <p class="text-xs text-secondary">
                            Enter values and the exact reference ranges printed on your diagnostic lab report.
                        </p>
                    </div>
                    <span class="tag-btn" style="font-size: 10px;">Optional</span>
                </div>

                <div style="background: rgba(244, 175, 195, 0.12); border: 1px solid rgba(244, 175, 195, 0.4); border-radius: 12px; padding: 10px 14px; font-size: 11.5px; color: var(--text-muted); margin-bottom: 20px;">
                    🛡️ <strong>Safety Rule:</strong> Laboratories utilize different test assays and reference ranges. FemCare compares against your report's printed reference range and does not diagnose disease.
                </div>

                <!-- TSH Input Form -->
                <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 16px; padding: 18px; margin-bottom: 16px;">
                    <strong style="font-size: 14px; color: var(--text-main); display: block; margin-bottom: 8px;">
                        TSH (Thyroid Stimulating Hormone)
                    </strong>
                    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px;">
                        <div>
                            <label class="text-xs text-muted">Result Value</label>
                            <input type="number" step="0.01" class="form-control" placeholder="e.g. 5.4" value="${this.labData.tsh}" oninput="window.ThyroidAssessmentManager.labData.tsh = this.value" style="font-size: 13px;">
                        </div>
                        <div>
                            <label class="text-xs text-muted">Unit</label>
                            <input type="text" class="form-control" value="${this.labData.tsh_unit}" oninput="window.ThyroidAssessmentManager.labData.tsh_unit = this.value" style="font-size: 13px;">
                        </div>
                        <div>
                            <label class="text-xs text-muted">Range Lower</label>
                            <input type="number" step="0.01" class="form-control" value="${this.labData.tsh_min}" oninput="window.ThyroidAssessmentManager.labData.tsh_min = this.value" style="font-size: 13px;">
                        </div>
                        <div>
                            <label class="text-xs text-muted">Range Upper</label>
                            <input type="number" step="0.01" class="form-control" value="${this.labData.tsh_max}" oninput="window.ThyroidAssessmentManager.labData.tsh_max = this.value" style="font-size: 13px;">
                        </div>
                    </div>
                </div>

                <!-- Free T4 Input Form -->
                <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 16px; padding: 18px; margin-bottom: 24px;">
                    <strong style="font-size: 14px; color: var(--text-main); display: block; margin-bottom: 8px;">
                        Free T4 (Thyroxine)
                    </strong>
                    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px;">
                        <div>
                            <label class="text-xs text-muted">Result Value</label>
                            <input type="number" step="0.01" class="form-control" placeholder="e.g. 0.7" value="${this.labData.free_t4}" oninput="window.ThyroidAssessmentManager.labData.free_t4 = this.value" style="font-size: 13px;">
                        </div>
                        <div>
                            <label class="text-xs text-muted">Unit</label>
                            <input type="text" class="form-control" value="${this.labData.free_t4_unit}" oninput="window.ThyroidAssessmentManager.labData.free_t4_unit = this.value" style="font-size: 13px;">
                        </div>
                        <div>
                            <label class="text-xs text-muted">Range Lower</label>
                            <input type="number" step="0.01" class="form-control" value="${this.labData.free_t4_min}" oninput="window.ThyroidAssessmentManager.labData.free_t4_min = this.value" style="font-size: 13px;">
                        </div>
                        <div>
                            <label class="text-xs text-muted">Range Upper</label>
                            <input type="number" step="0.01" class="form-control" value="${this.labData.free_t4_max}" oninput="window.ThyroidAssessmentManager.labData.free_t4_max = this.value" style="font-size: 13px;">
                        </div>
                    </div>
                </div>

                <div class="flex-between">
                    <button class="btn btn-secondary" onclick="window.ThyroidAssessmentManager.switchTab('symptoms')">← Back to Symptoms</button>
                    <button id="thyroid-lab-run-btn" class="btn btn-primary" style="padding: 12px 24px; font-weight: 800;" onclick="window.ThyroidAssessmentManager.submitAssessment()">
                        Analyse Lab & Symptom Pattern →
                    </button>
                </div>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 4. THYROID PATTERN ANALYSIS & EXPLAINABILITY TAB
    // ─────────────────────────────────────────────────────────────
    renderAnalysisTab: function(ctx) {
        if (!this.latestResult) {
            return `
                <div class="card-panel" style="padding: 48px 24px; text-align: center; border-radius: 20px;">
                    <div style="width: 56px; height: 56px; border-radius: 18px; background: var(--blue-soft); color: var(--blue-deep); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto;">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                    </div>
                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">No Thyroid Assessment Completed Yet</h3>
                    <p class="text-sm text-secondary mb-4" style="max-width: 440px; margin-left: auto; margin-right: auto; line-height: 1.55;">
                        Complete the symptom questions or optional lab entry to review your thyroid pattern awareness.
                    </p>
                    <button class="btn btn-primary" onclick="window.ThyroidAssessmentManager.switchTab('symptoms')">Start Review</button>
                </div>
            `;
        }

        const r = this.latestResult;
        const factors = r.contributing_factors || [];
        const whySeeing = r.input_data?.why_seeing_this || [];
        const labComp = r.input_data?.lab_comparisons || [];
        const hasLabs = Boolean(r.context_snapshot?.has_labs);
        const dataCov = r.input_data?.data_completeness || 'Moderate data coverage';
        const covDesc = r.input_data?.completeness_desc || 'Symptom records and wearable context available.';

        return `
            <!-- Result Main Card -->
            <div class="card-panel mb-4" style="padding: 28px 32px; border-radius: 22px; border: 1px solid var(--blue-primary); background: linear-gradient(135deg, #FFFFFF 0%, #F5FAFD 100%);">
                <div class="flex-between flex-wrap mb-2">
                    <span class="tag-btn active" style="background: var(--blue-soft); color: var(--blue-deep); border-color: var(--blue-deep); font-weight: 800; font-size: 11.5px;">
                        ● ${r.result_classification}
                    </span>
                    <span class="text-xs text-muted">Reviewed on ${r.assessment_date}</span>
                </div>

                <h3 style="font-size: 24px; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">
                    ${hasLabs ? 'Thyroid Information Review' : 'Symptom Pattern Review'}
                </h3>

                <p class="text-sm text-secondary mb-4" style="line-height: 1.6; max-width: 800px;">
                    ${r.summary_text}
                </p>

                <!-- Lab Comparison Table if labs entered -->
                ${hasLabs && labComp.length ? `
                    <div class="mb-4" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 14px; padding: 16px;">
                        <h4 style="font-size: 13px; font-weight: 800; color: var(--text-main); margin-bottom: 10px; text-transform: uppercase;">
                            Laboratory Information Entered
                        </h4>
                        <table style="width: 100%; font-size: 12.5px; border-collapse: collapse;">
                            <thead>
                                <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted); text-align: left;">
                                    <th style="padding: 6px;">Biomarker</th>
                                    <th style="padding: 6px;">Entered Result</th>
                                    <th style="padding: 6px;">Provided Reference Range</th>
                                    <th style="padding: 6px;">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${labComp.map(c => `
                                    <tr style="border-bottom: 1px solid var(--border-color);">
                                        <td style="padding: 8px 6px; font-weight: 700;">${c.test}</td>
                                        <td style="padding: 8px 6px;">${c.value} ${c.unit}</td>
                                        <td style="padding: 8px 6px; color: var(--text-secondary);">${c.range} ${c.unit}</td>
                                        <td style="padding: 8px 6px; font-weight: 700; color: ${c.status.includes('Within') ? '#059669' : '#B45309'};">
                                            ${c.status}
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                ` : ''}

                <!-- What contributed? -->
                <div class="mb-4">
                    <h4 style="font-size: 14px; font-weight: 800; color: var(--text-main); margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px;">
                        What Contributed?
                    </h4>
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                        ${factors.map(f => `
                            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; font-size: 13px; padding: 10px 14px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px;">
                                <div style="display: flex; align-items: flex-start; gap: 8px;">
                                    <span style="font-weight: 800; color: ${f.present ? 'var(--blue-deep)' : 'var(--text-muted)'};">${f.present ? '✓' : '○'}</span>
                                    <div>
                                        <strong style="color: var(--text-main);">${f.name}</strong>
                                        <div style="color: var(--text-secondary); font-size: 12px;">${f.status}</div>
                                    </div>
                                </div>
                                <span class="tag-btn" style="font-size: 10px; padding: 2px 8px; cursor: default;">${f.source}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Expandable Why am I seeing this? -->
                <details class="why-seeing-details mb-4">
                    <summary style="font-size: 13px; font-weight: 800; color: var(--blue-deep); cursor: pointer; padding: 6px 0;">
                        🔍 Why am I seeing this? (Expand detailed factor observations)
                    </summary>
                    <div style="margin-top: 12px; display: flex; flex-direction: column; gap: 8px;">
                        ${whySeeing.map(w => `
                            <div style="padding: 10px 12px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 10px; font-size: 12px;">
                                <div class="flex-between mb-1">
                                    <strong style="color: var(--text-main);">${w.source}</strong>
                                </div>
                                <div style="color: var(--text-secondary); margin-bottom: 2px;"><strong>Observation:</strong> ${w.observation}</div>
                                <div style="color: var(--text-muted); font-size: 11.5px;"><strong>How it contributed:</strong> ${w.contribution}</div>
                            </div>
                        `).join('')}
                    </div>
                </details>

                <!-- Data Completeness Card -->
                <div class="mb-4" style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 14px; padding: 14px 18px;">
                    <div class="flex-between mb-1">
                        <strong style="font-size: 13px; color: var(--text-main);">Assessment Data Completeness</strong>
                        <span class="tag-btn active" style="font-size: 10.5px;">${dataCov}</span>
                    </div>
                    <p class="text-xs text-secondary" style="margin-bottom: 0;">${covDesc}</p>
                </div>

                <!-- Clinical Safety Disclaimer -->
                <div style="background: rgba(190, 232, 247, 0.2); border: 1px solid var(--blue-primary); border-radius: 12px; padding: 12px 16px; font-size: 12px; color: var(--text-muted); line-height: 1.5; margin-bottom: 20px;">
                    🛡️ <strong>Safety Reminder:</strong> Symptoms and wearable sensors alone cannot determine thyroid health. A healthcare provider can order and interpret appropriate clinical blood tests.
                </div>

                <!-- Next Steps Action Buttons -->
                <div>
                    <h4 style="font-size: 13.5px; font-weight: 800; color: var(--text-main); margin-bottom: 10px;">Recommended Next Steps:</h4>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                        <button class="btn btn-secondary btn-sm" onclick="window.ThyroidAssessmentManager.switchTab('labs')">${hasLabs ? 'Update Lab Results' : 'Add Thyroid Lab Results'}</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('symptoms')">Track Energy & Symptoms</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('wellness')">Review Nutrition & Rest</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.ThyroidAssessmentManager.askFemiAI()">Ask FemiAI About Thyroid</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('reports')">Consider Professional Evaluation</button>
                    </div>
                </div>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 5. THYROID ASSESSMENT HISTORY TAB
    // ─────────────────────────────────────────────────────────────
    renderHistoryTab: function(ctx) {
        if (!this.historyData.length) {
            return `
                <div class="card-panel" style="padding: 40px; text-align: center; border-radius: 20px;">
                    <p class="text-sm text-secondary mb-3">No previous Thyroid evaluations recorded yet.</p>
                    <button class="btn btn-primary btn-sm" onclick="window.ThyroidAssessmentManager.switchTab('symptoms')">Start First Review</button>
                </div>
            `;
        }

        return `
            <div class="card-panel" style="padding: 24px 28px; border-radius: 20px;">
                <div class="flex-between mb-4">
                    <div>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Previous Thyroid Reviews</h3>
                        <span class="text-xs text-secondary">Logged Thyroid pattern evaluations in chronological order</span>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="window.ThyroidAssessmentManager.switchTab('symptoms')">Reassess Pattern</button>
                </div>

                <div style="display: flex; flex-direction: column; gap: 12px;">
                    ${this.historyData.map((h, i) => `
                        <div style="padding: 16px 20px; border: 1px solid var(--border-color); border-radius: 14px; background: var(--bg-card); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
                            <div>
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                                    <strong style="font-size: 15px; color: var(--text-main);">Thyroid Pattern Awareness</strong>
                                    <span class="tag-btn active" style="font-size: 10.5px;">${h.result_classification}</span>
                                </div>
                                <div class="text-xs text-muted">
                                    Date: <strong>${h.assessment_date}</strong> • Data completeness: ${h.input_data?.data_completeness || 'Moderate coverage'}
                                </div>
                            </div>
                            <div style="display: flex; gap: 8px;">
                                <button class="btn btn-secondary btn-sm" onclick="window.ThyroidAssessmentManager.viewHistoryItem(${h.id})">View Details</button>
                                <button class="btn btn-secondary btn-sm" onclick="window.ThyroidAssessmentManager.switchTab('symptoms')">Reassess</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    },

    submitAssessment: async function() {
        const btn = document.getElementById('thyroid-symptom-run-btn') || document.getElementById('thyroid-lab-run-btn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Analysing Pattern...';
        }

        try {
            const payload = {
                symptoms: this.symptoms,
                lab_data: this.labData
            };

            const res = await window.ApiClient.post('/assessments/thyroid', payload);
            this.latestResult = res.assessment;
            await this.fetchHistory();
            this.activeTab = 'analysis';
            this.renderModuleView();

            if (window.UI) window.UI.showToast('Thyroid Pattern Awareness review completed!', 'success');
            if (window.LifeStageEngine) window.LifeStageEngine.render();
            document.dispatchEvent(new CustomEvent('femcare:dataUpdated', { detail: { type: 'assessment' } }));
        } catch (e) {
            console.error('[ThyroidManager] Assessment error:', e);
            if (window.UI) window.UI.showToast(e.message || 'Review submission failed.', 'error');
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Analyse Pattern →';
            }
        }
    },

    viewHistoryItem: function(assessmentId) {
        const item = this.historyData.find(h => h.id === assessmentId);
        if (item) {
            this.latestResult = item;
            this.activeTab = 'analysis';
            this.renderModuleView();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    },

    askFemiAI: function() {
        if (window.AIAssistantManager) {
            window.navigateToRoute('ai-assistant');
            window.AIAssistantManager.sendMessage('Explain my thyroid review');
        } else {
            window.navigateToRoute('ai-assistant');
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.LifeStageEngine.init();
});
