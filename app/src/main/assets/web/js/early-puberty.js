// FemCare — Early Puberty Pattern Awareness Flagship Module Engine (js/early-puberty.js)

window.EarlyPubertyManager = {
    data: null,
    activeTab: 'overview',
    historyData: [],
    documentsData: [],
    checkinsData: [],
    timelineFilter: 'all',
    editingMilestoneId: null,
    editingGrowthId: null,
    reviewWizardStep: 1,
    reviewWizardAnswers: {},

    init: function () {
        const container = document.getElementById('early-puberty');
        if (container) {
            this.render();
        }
    },

    onRouteActivated: function () {
        const container = document.getElementById('early-puberty');
        if (!container || container.children.length === 0 || !document.getElementById('ep-tab-content')) {
            this.render();
        } else {
            this.loadData();
        }
    },

    loadData: async function () {
        if (!window.ApiClient) return;
        try {
            const data = await window.ApiClient.get('/early-puberty/data');
            this.data = data;
            const history = await window.ApiClient.get('/early-puberty/history');
            this.historyData = history ? (history.assessments || []) : [];
            this.documentsData = data.documents || [];
            this.checkinsData = data.checkins || [];
            
            if (data.review_draft && data.review_draft.step_data) {
                this.reviewWizardAnswers = data.review_draft.step_data;
                this.reviewWizardStep = data.review_draft.current_step || 1;
            }
            
            this.renderTabContent();
            this.updateHeaderBadge();
            this.updateHeroCTA();
        } catch (e) {
            console.warn('[EarlyPubertyManager] Fetch data error:', e);
            if (!this.data) {
                this.data = {
                    date_of_birth: null,
                    milestones: [],
                    growth_records: [],
                    growth_velocity: { has_velocity: false },
                    coverage_checklist: []
                };
            }
            this.renderTabContent();
        }
    },

    updateHeaderBadge: function () {
        const d = this.data;
        if (!d) return;
        const statusEl = document.getElementById('early-puberty-card-status');
        if (statusEl) {
            const latest = d.latest_assessment;
            const statusLabel = latest ? latest.result_classification : (d.data_coverage === 'Not Enough Information' ? 'Not Assessed Yet' : 'Building Timeline');
            statusEl.textContent = `● ${statusLabel}`;
            
            if (statusLabel.includes('Recommended') || statusLabel.includes('Earlier-than')) {
                statusEl.style.background = 'rgba(217, 119, 6, 0.12)';
                statusEl.style.color = '#B45309';
                statusEl.style.borderColor = '#B45309';
            } else if (statusLabel.includes('Tracking')) {
                statusEl.style.background = 'rgba(30, 58, 138, 0.12)';
                statusEl.style.color = 'var(--blue-deep)';
                statusEl.style.borderColor = 'var(--blue-deep)';
            } else {
                statusEl.style.background = 'rgba(100, 116, 139, 0.12)';
                statusEl.style.color = '#64748B';
                statusEl.style.borderColor = '#CBD5E1';
            }
        }
    },

    updateHeroCTA: function () {
        const btn = document.getElementById('ep-hero-primary-cta');
        if (!btn) return;
        
        const hasDraft = this.data && this.data.review_draft;
        const hasReview = this.data && this.data.latest_assessment;

        btn.onclick = (e) => {
            if (e) e.stopPropagation();
            window.EarlyPubertyManager.startReviewWizard();
        };

        if (hasDraft) {
            btn.innerHTML = `<span>Continue Development Review (Step ${this.reviewWizardStep} of 6) →</span>`;
        } else if (hasReview) {
            btn.innerHTML = `<span>Update Development Review →</span>`;
        } else {
            btn.innerHTML = `<span>Start Development Review →</span>`;
        }
    },

    switchTab: function (tabName) {
        this.activeTab = tabName;
        document.querySelectorAll('#early-puberty .filter-tab').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-tab') === tabName);
        });
        this.renderTabContent();
    },

    render: function () {
        const container = document.getElementById('early-puberty');
        if (!container) return;

        container.innerHTML = `
            <!-- Premium Image & Stagger Hero -->
            <div class="card-panel mb-4 ep-hero-wrapper" style="padding: 0; overflow: hidden; border-radius: 24px; position: relative; border: 1px solid var(--border-color); background: var(--bg-card);">
                <div class="ep-ambient-glow"></div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; min-height: 280px;">
                    <div style="padding: 32px 36px; display: flex; flex-direction: column; justify-content: center; z-index: 10; position: relative;">
                        <div class="ep-hero-badge" style="display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; color: var(--pink-deep); background: rgba(244,175,195,0.25); padding: 4px 12px; border-radius: 9px; align-self: flex-start; margin-bottom: 12px;">
                            🌱 LIFE STAGE INTELLIGENCE
                        </div>
                        <h2 class="ep-hero-title" style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: var(--text-main); margin-bottom: 8px; line-height: 1.25;">
                            Early Puberty Pattern Awareness
                        </h2>
                        <p class="ep-hero-desc" style="font-size: 13.5px; color: var(--text-secondary); line-height: 1.6; margin-bottom: 18px;">
                            Track growth and development timing over time, understand recorded changes, and know when professional review may be useful.
                        </p>
                        
                        <div class="ep-hero-actions" style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 12px; position: relative; z-index: 20;">
                            <button id="ep-hero-primary-cta" class="btn btn-primary" onclick="event.stopPropagation(); window.EarlyPubertyManager.startReviewWizard();">
                                Start Development Review →
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); window.EarlyPubertyManager.openAddGrowthModal();">
                                + Add Height
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); window.EarlyPubertyManager.openAddMilestoneModal();">
                                + Add Milestone
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); window.EarlyPubertyManager.openMonthlyCheckinModal();">
                                📅 Monthly Check-in
                            </button>
                        </div>
                        
                        <div class="ep-hero-safety" style="font-size: 11px; color: var(--pink-deep); font-weight: 600;">
                            🛡️ <em>FemCare provides longitudinal health pattern awareness and does not diagnose precocious puberty.</em>
                        </div>
                    </div>

                    <div class="ep-hero-image" style="position: relative; overflow: hidden; background: linear-gradient(135deg, rgba(244,175,195,0.3), rgba(190,232,247,0.3));">
                        <img src="assets/early_puberty_hero.jpg" alt="Parent and young person discussing health comfortably" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.94;" onerror="this.style.display='none';">
                        <div style="position: absolute; inset: 0; pointer-events: none; background: linear-gradient(to right, var(--bg-card) 0%, transparent 40%);"></div>
                    </div>
                </div>
            </div>

            <!-- Guardian & Young Person Guided Mode Banner -->
            <div class="card-panel mb-4" style="background: linear-gradient(135deg, rgba(230, 247, 253, 0.4) 0%, rgba(251, 225, 234, 0.3) 100%); border-left: 4px solid var(--blue-accent); padding: 14px 20px; border-radius: 14px;">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
                    <div style="display: flex; align-items: center; gap: 12px; font-size: 13px; color: var(--text-main);">
                        <span style="font-size: 20px;">👨‍👩‍👧</span>
                        <div>
                            <strong>Guardian & Young Person Guided Mode:</strong>
                            <span style="color: var(--text-secondary);"> This section may be completed by a parent/guardian or together with the young person.</span>
                        </div>
                    </div>
                    <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); background: var(--bg-card); padding: 4px 12px; border-radius: 8px; border: 1px solid var(--border-color);">
                        🔒 Privacy Guard: No body photographs required
                    </div>
                </div>
            </div>

            <!-- 5 SVG Icon Navigation Tabs -->
            <div class="filter-tabs mb-4" style="border-bottom: 1px solid var(--border-color); padding-bottom: 8px; display: flex; gap: 8px; overflow-x: auto;">
                <button class="filter-tab ${this.activeTab === 'overview' ? 'active' : ''}" data-tab="overview" onclick="window.EarlyPubertyManager.switchTab('overview')">
                    <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                    Overview
                </button>
                <button class="filter-tab ${this.activeTab === 'timeline' ? 'active' : ''}" data-tab="timeline" onclick="window.EarlyPubertyManager.switchTab('timeline')">
                    <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                    Development Timeline
                </button>
                <button class="filter-tab ${this.activeTab === 'growth' ? 'active' : ''}" data-tab="growth" onclick="window.EarlyPubertyManager.switchTab('growth')">
                    <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
                    Growth Tracking
                </button>
                <button class="filter-tab ${this.activeTab === 'review' ? 'active' : ''}" data-tab="review" onclick="window.EarlyPubertyManager.switchTab('review')">
                    <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                    Pattern Review
                </button>
                <button class="filter-tab ${this.activeTab === 'history' ? 'active' : ''}" data-tab="history" onclick="window.EarlyPubertyManager.switchTab('history')">
                    <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
                    Review History
                </button>
            </div>

            <!-- Main Tab Container -->
            <div id="ep-tab-content">
                <div class="skeleton-card" style="height: 240px;"></div>
            </div>
        `;

        this.loadData();
    },

    renderTabContent: function () {
        const container = document.getElementById('ep-tab-content');
        if (!container) return;

        switch (this.activeTab) {
            case 'overview':
                container.innerHTML = this.buildOverviewHTML();
                break;
            case 'timeline':
                container.innerHTML = this.buildTimelineHTML();
                break;
            case 'growth':
                container.innerHTML = this.buildGrowthHTML();
                setTimeout(() => this.drawGrowthChart(), 50);
                break;
            case 'review':
                container.innerHTML = this.buildReviewHTML();
                break;
            case 'history':
                container.innerHTML = this.buildHistoryHTML();
                break;
            default:
                container.innerHTML = this.buildOverviewHTML();
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 1. OVERVIEW TAB
    // ─────────────────────────────────────────────────────────────
    buildOverviewHTML: function () {
        const d = this.data;
        if (!d) return '<div class="card-panel"><p>Loading profile data...</p></div>';

        const ageStr = (d.current_age && d.current_age.formatted) ? d.current_age.formatted : 'Not set';
        const heightCount = d.growth_records ? d.growth_records.length : 0;
        const milestoneCount = d.milestones ? d.milestones.length : 0;

        const latestHeight = (d.growth_records && d.growth_records.length > 0)
            ? `${d.growth_records[d.growth_records.length - 1].height_cm} cm`
            : 'Not recorded';

        let velStr = 'Not available';
        let velSub = 'Add at least 2 appropriately spaced height measurements.';
        if (heightCount >= 2 && d.growth_velocity && d.growth_velocity.has_velocity) {
            velStr = `${d.growth_velocity.velocity_cm_yr} cm/year`;
            velSub = d.growth_velocity.is_accelerated ? '⚡ Recent growth appears faster than earlier measurements' : 'Growth history recorded';
        } else if (heightCount >= 1) {
            velStr = '1 height logged';
            velSub = 'Need 1 more height measurement (30+ days apart)';
        }

        const menarcheStr = (d.menarche_info && d.menarche_info.has_menstruation_logged)
            ? `First period logged (${d.menarche_info.age_at_menarche ? d.menarche_info.age_at_menarche.formatted : 'Age N/A'})`
            : 'Not recorded / Not started';

        const latestReviewDate = d.latest_assessment ? d.latest_assessment.result_classification : 'Not assessed yet';

        let nextActionTitle = 'Your information is ready for a Development Pattern Review';
        let nextActionSub = 'FemCare will evaluate recorded milestone dates, growth velocity, and progression rates.';
        let nextActionBtnText = 'Run Pattern Review →';
        let nextActionFn = "window.EarlyPubertyManager.switchTab('review')";

        if (!d.date_of_birth) {
            nextActionTitle = 'Set Child / Young Person Date of Birth';
            nextActionSub = 'Add Date of Birth to calculate age at recorded development milestones.';
            nextActionBtnText = '📅 Edit Date of Birth';
            nextActionFn = "window.EarlyPubertyManager.openUpdateDOBModal()";
        } else if (heightCount === 0) {
            nextActionTitle = 'Log First Height Measurement';
            nextActionSub = 'Add a height measurement to begin building longitudinal growth history.';
            nextActionBtnText = '+ Log Height';
            nextActionFn = "window.EarlyPubertyManager.openAddGrowthModal()";
        } else if (milestoneCount === 0) {
            nextActionTitle = 'Record First Development Change';
            nextActionSub = 'Log physical development observations (e.g. breast development, growth spurt, body odor) to build a timeline.';
            nextActionBtnText = '+ Add Milestone';
            nextActionFn = "window.EarlyPubertyManager.openAddMilestoneModal()";
        }

        return `
            <!-- Metrics Summary Grid -->
            <div class="metrics-grid mb-4" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
                <div class="card-panel" style="padding: 18px 20px;">
                    <div class="flex-between">
                        <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase;">Child / Young Person Age</span>
                        <button class="btn btn-secondary btn-sm" style="padding: 2px 6px; font-size: 10px;" onclick="window.EarlyPubertyManager.openUpdateDOBModal()">📅 Edit DOB</button>
                    </div>
                    <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-top: 6px;">${ageStr}</div>
                    <span class="text-xs text-secondary">${d.date_of_birth || 'Click Edit DOB to set'}</span>
                </div>
                <div class="card-panel" style="padding: 18px 20px;">
                    <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase;">Height Records</span>
                    <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-top: 6px;">${latestHeight}</div>
                    <span class="text-xs text-secondary">${heightCount} measurement(s) logged</span>
                </div>
                <div class="card-panel" style="padding: 18px 20px;">
                    <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase;">Growth Velocity</span>
                    <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-top: 6px;">${velStr}</div>
                    <span class="text-xs text-secondary">${velSub}</span>
                </div>
                <div class="card-panel" style="padding: 18px 20px;">
                    <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase;">Milestones Tracked</span>
                    <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-top: 6px;">${milestoneCount}</div>
                    <span class="text-xs text-secondary">${milestoneCount > 0 ? 'User/Guardian confirmed' : 'Not recorded yet'}</span>
                </div>
                <div class="card-panel" style="padding: 18px 20px;">
                    <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase;">Menstrual Status</span>
                    <div style="font-size: 15px; font-weight: 800; color: var(--text-main); margin-top: 6px;">${menarcheStr}</div>
                    <span class="text-xs text-secondary">${d.menarche_info && d.menarche_info.has_menstruation_logged ? 'Cycle Module Connected' : 'No period logged'}</span>
                </div>
                <div class="card-panel" style="padding: 18px 20px;">
                    <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase;">Last Development Review</span>
                    <div style="font-size: 15px; font-weight: 800; color: var(--text-main); margin-top: 6px;">${latestReviewDate}</div>
                    <span class="text-xs text-secondary">Data Coverage: ${d.data_coverage || 'Building Timeline'}</span>
                </div>
            </div>

            <!-- Your Development Data Coverage -->
            <div class="card-panel mb-4">
                <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 12px; color: var(--text-main);">Your Development Data</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px;">
                    ${(d.coverage_checklist || []).map(c => `
                        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 10px;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-size: 14px; color: ${c.available ? '#059669' : 'var(--text-muted)'};">${c.available ? '✓' : '○'}</span>
                                <span style="font-size: 13px; font-weight: 600; color: var(--text-main);">${c.label}</span>
                            </div>
                            <span class="text-xs ${c.available ? 'text-primary font-bold' : 'text-muted'}">${c.available ? 'Available' : 'Not Recorded'}</span>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Dynamic Recommended Next Step -->
            <div class="card-panel flex-between flex-wrap mb-4" style="gap: 16px; background: linear-gradient(135deg, var(--pink-soft) 0%, var(--blue-soft) 100%);">
                <div>
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 4px;">Recommended Next Step</h4>
                    <p class="text-sm text-secondary" style="margin: 0;">${nextActionTitle}: ${nextActionSub}</p>
                </div>
                <button class="btn btn-primary" onclick="${nextActionFn}">
                    ${nextActionBtnText}
                </button>
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 2. DEVELOPMENT TIMELINE TAB
    // ─────────────────────────────────────────────────────────────
    buildTimelineHTML: function () {
        const d = this.data;
        if (!d) return '<div class="card-panel"><p>Loading timeline...</p></div>';

        let milestones = d.milestones || [];
        const filter = this.timelineFilter || 'all';

        if (filter === 'development') {
            milestones = milestones.filter(m => !m.milestone_type.toLowerCase().includes('menstruation') && !m.milestone_type.toLowerCase().includes('growth'));
        } else if (filter === 'growth') {
            milestones = milestones.filter(m => m.milestone_type.toLowerCase().includes('growth'));
        } else if (filter === 'menstrual') {
            milestones = milestones.filter(m => m.milestone_type.toLowerCase().includes('menstruation') || m.milestone_type.toLowerCase().includes('period'));
        }

        return `
            <div class="card-panel mb-4">
                <div class="flex-between flex-wrap mb-3" style="gap: 12px;">
                    <div>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Development Timeline</h3>
                        <p class="text-sm text-secondary">A chronological view of recorded growth and physical development milestones.</p>
                    </div>
                    <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                        <div class="filter-tabs" style="margin-bottom: 0;">
                            <button class="filter-tab ${filter === 'all' ? 'active' : ''}" onclick="window.EarlyPubertyManager.setTimelineFilter('all')">All</button>
                            <button class="filter-tab ${filter === 'development' ? 'active' : ''}" onclick="window.EarlyPubertyManager.setTimelineFilter('development')">Development</button>
                            <button class="filter-tab ${filter === 'growth' ? 'active' : ''}" onclick="window.EarlyPubertyManager.setTimelineFilter('growth')">Growth</button>
                            <button class="filter-tab ${filter === 'menstrual' ? 'active' : ''}" onclick="window.EarlyPubertyManager.setTimelineFilter('menstrual')">Menstrual</button>
                        </div>
                        <button class="btn btn-primary btn-sm" onclick="window.EarlyPubertyManager.openAddMilestoneModal()">
                            + Add Milestone
                        </button>
                    </div>
                </div>

                ${milestones.length === 0 ? `
                    <div style="padding: 36px 20px; text-align: center; background: var(--bg-main); border: 1px dashed var(--border-color); border-radius: 16px;">
                        <div style="font-size: 32px; margin-bottom: 8px;">🌱</div>
                        <h4 style="font-size: 16px; font-weight: 700;">No development changes recorded yet</h4>
                        <p class="text-sm text-secondary" style="max-width: 480px; margin: 0 auto 16px auto;">
                            Record physical growth measurements and milestone observations over time to build an understandable timeline.
                        </p>
                        <div style="display: flex; gap: 10px; justify-content: center;">
                            <button class="btn btn-primary btn-sm" onclick="window.EarlyPubertyManager.openAddMilestoneModal()">+ Add First Milestone</button>
                            <button class="btn btn-secondary btn-sm" onclick="window.EarlyPubertyManager.openAddGrowthModal()">+ Add Height</button>
                        </div>
                    </div>
                ` : `
                    <div class="ep-events-list mt-4" style="display: flex; flex-direction: column; gap: 12px; position: relative; padding-left: 20px; border-left: 2px solid var(--pink-soft);">
                        ${milestones.map(m => `
                            <div class="card-panel" style="padding: 14px 18px; border-left: 4px solid ${m.is_approximate_date ? 'var(--blue-accent)' : 'var(--pink-primary)'}; background: var(--bg-card); position: relative;">
                                <div style="position: absolute; left: -27px; top: 18px; width: 12px; height: 12px; border-radius: 50%; background: var(--pink-primary); border: 2px solid #fff;"></div>
                                <div class="flex-between flex-wrap" style="gap: 8px;">
                                    <div style="display: flex; align-items: center; gap: 10px;">
                                        <span style="font-size: 20px;">🌸</span>
                                        <div>
                                            <div style="font-size: 15px; font-weight: 700; color: var(--text-main);">${m.milestone_type}</div>
                                            <div class="text-xs text-secondary">
                                                Date: <strong>${m.observed_date}</strong> • Age at Event: <strong>${m.age_at_event || 'Calculated from DOB'}</strong>
                                                ${m.is_approximate_date ? ' (Approximate)' : ''}
                                                • Source: <strong>Guardian Confirmed</strong>
                                            </div>
                                        </div>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <span class="tag-btn" style="font-size: 11px; font-weight: 700; background: var(--bg-main);">${m.progression}</span>
                                        <button class="btn btn-secondary btn-sm" style="padding: 2px 8px; font-size: 11px;" onclick="window.EarlyPubertyManager.openEditMilestoneModal(${m.id})">Edit</button>
                                        <button class="btn btn-secondary btn-sm" style="padding: 2px 8px; font-size: 11px; color: var(--status-red);" onclick="window.EarlyPubertyManager.confirmDeleteMilestone(${m.id})">Delete</button>
                                    </div>
                                </div>
                                ${m.notes ? `<div class="text-xs text-muted mt-2" style="background: var(--bg-main); padding: 6px 10px; border-radius: 6px;">Note: ${m.notes}</div>` : ''}
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        `;
    },

    setTimelineFilter: function (filterName) {
        this.timelineFilter = filterName;
        this.renderTabContent();
    },

    // ─────────────────────────────────────────────────────────────
    // 3. GROWTH TRACKING TAB
    // ─────────────────────────────────────────────────────────────
    buildGrowthHTML: function () {
        const d = this.data;
        if (!d) return '<div class="card-panel"><p>Loading growth data...</p></div>';

        const growth = d.growth_records || [];
        const vel = d.growth_velocity || {};

        return `
            <div class="card-panel mb-4">
                <div class="flex-between flex-wrap mb-3" style="gap: 12px;">
                    <div>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Growth Tracking</h3>
                        <p class="text-sm text-secondary">Longitudinal height measurements and annualized growth velocity calculation.</p>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="window.EarlyPubertyManager.openAddGrowthModal()">
                        + Add Height
                    </button>
                </div>

                <div class="card-panel mb-4" style="background: linear-gradient(135deg, rgba(230, 247, 253, 0.4), rgba(251, 225, 234, 0.4)); border-radius: 16px; padding: 20px 24px;">
                    <div class="flex-between flex-wrap" style="gap: 16px;">
                        <div>
                            <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase;">Recent Annualized Growth Velocity</span>
                            <div style="font-size: 26px; font-weight: 800; color: var(--text-main); margin-top: 4px;">
                                ${vel.has_velocity ? `${vel.velocity_cm_yr} cm/year` : 'Not available'}
                            </div>
                            <span class="text-xs text-secondary">${vel.detail || 'Add at least 2 appropriately spaced height measurements.'}</span>
                        </div>
                        <div style="text-align: right;">
                            <div class="tag-btn" style="font-size: 11px; font-weight: 700; background: var(--bg-card); display: inline-block;">
                                Data Source: User / Guardian Entered Height
                            </div>
                            ${vel.is_accelerated ? `
                                <div class="mt-2 text-xs font-bold" style="color: #B45309; background: rgba(217,119,6,0.12); padding: 4px 10px; border-radius: 8px;">
                                    ⚡ Recent growth appears faster than earlier measurements (> 7.5 cm/yr)
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>

                <div class="mb-4">
                    <h4 style="font-size: 15px; font-weight: 700; margin-bottom: 10px; color: var(--text-main);">Height Over Time</h4>
                    <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; padding: 16px; height: 260px; position: relative;">
                        <canvas id="ep-growth-chart" style="width: 100%; height: 100%;"></canvas>
                    </div>
                </div>

                <h4 style="font-size: 15px; font-weight: 700; margin-bottom: 10px; color: var(--text-main);">Measurement History</h4>
                ${growth.length === 0 ? `
                    <p class="text-sm text-muted">No height measurements recorded yet. Click "+ Add Height" above to start tracking.</p>
                ` : `
                    <div style="overflow-x: auto;">
                        <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
                            <thead>
                                <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted); text-align: left;">
                                    <th style="padding: 8px;">Date</th>
                                    <th style="padding: 8px;">Height (cm)</th>
                                    <th style="padding: 8px;">Weight (kg)</th>
                                    <th style="padding: 8px;">Source</th>
                                    <th style="padding: 8px; text-align: right;">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${growth.map(g => `
                                    <tr style="border-bottom: 1px solid var(--border-color);">
                                        <td style="padding: 10px 8px; font-weight: 700;">${g.measurement_date}</td>
                                        <td style="padding: 10px 8px;"><strong>${g.height_cm}</strong> cm</td>
                                        <td style="padding: 10px 8px;">${g.weight_kg ? `${g.weight_kg} kg` : '—'}</td>
                                        <td style="padding: 10px 8px; color: var(--text-secondary);">${g.source}</td>
                                        <td style="padding: 10px 8px; text-align: right;">
                                            <button class="btn btn-secondary btn-sm" style="font-size: 11px; padding: 2px 8px; margin-right: 4px;" onclick="window.EarlyPubertyManager.openEditGrowthModal(${g.id})">Edit</button>
                                            <button class="btn btn-secondary btn-sm" style="font-size: 11px; padding: 2px 8px; color: var(--status-red);" onclick="window.EarlyPubertyManager.confirmDeleteGrowth(${g.id})">Delete</button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `}
            </div>
        `;
    },

    drawGrowthChart: function () {
        const canvas = document.getElementById('ep-growth-chart');
        if (!canvas || !canvas.parentElement) return;
        const ctx = canvas.getContext('2d');
        const d = this.data;
        if (!d || !d.growth_records || d.growth_records.length === 0) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#64748B';
            ctx.font = '13px sans-serif';
            ctx.fillText('No height records available to render curve. Add height measurements above.', 20, 40);
            return;
        }

        const width = canvas.width = canvas.parentElement.clientWidth || 600;
        const height = canvas.height = canvas.parentElement.clientHeight || 220;

        const recs = d.growth_records;
        const heights = recs.map(r => r.height_cm);
        const minH = Math.min(...heights) - 5;
        const maxH = Math.max(...heights) + 5;

        const padding = 40;
        const chartW = width - padding * 2;
        const chartH = height - padding * 2;

        ctx.clearRect(0, 0, width, height);

        ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padding + (chartH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();

            const val = Math.round((maxH - ((maxH - minH) / 4) * i) * 10) / 10;
            ctx.fillStyle = '#94A3B8';
            ctx.font = '10px sans-serif';
            ctx.fillText(`${val} cm`, 5, y + 3);
        }

        ctx.beginPath();
        ctx.strokeStyle = '#C96C89';
        ctx.lineWidth = 3;

        const points = [];
        recs.forEach((r, idx) => {
            const x = padding + (chartW / (recs.length === 1 ? 1 : recs.length - 1)) * (recs.length === 1 ? 0.5 : idx);
            const y = padding + chartH - ((r.height_cm - minH) / (maxH - minH)) * chartH;
            points.push({ x, y, r });
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        points.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#C96C89';
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#1E293B';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText(`${p.r.height_cm} cm`, p.x - 18, p.y - 12);
        });
    },

    // ─────────────────────────────────────────────────────────────
    // 4. PATTERN REVIEW TAB
    // ─────────────────────────────────────────────────────────────
    buildReviewHTML: function () {
        const d = this.data;
        if (!d) return '<div class="card-panel"><p>Loading pattern review...</p></div>';

        const latest = d.latest_assessment;
        const resultCategory = latest ? latest.result_classification : 'Not Assessed Yet';
        const summaryText = latest ? latest.summary_text : 'Click "Run Development Pattern Review" below to evaluate recorded milestone dates, growth velocity, and progression rates.';
        const factors = latest ? (latest.contributing_factors || []) : [];

        const milestoneCount = d.milestones ? d.milestones.length : 0;
        const heightCount = d.growth_records ? d.growth_records.length : 0;

        return `
            <div class="card-panel mb-4" style="background: linear-gradient(135deg, var(--bg-card) 0%, rgba(251,225,234,0.2) 100%);">
                <div class="flex-between flex-wrap mb-4" style="gap: 16px;">
                    <div>
                        <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--pink-deep); background: var(--pink-soft); padding: 3px 10px; border-radius: 8px; margin-bottom: 6px;">
                            ⚙️ Deterministic Rule Engine (v1.0)
                        </div>
                        <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main);">Development Pattern Review Result</h3>
                    </div>
                    <button class="btn btn-primary" onclick="window.EarlyPubertyManager.runReview()">
                        🔄 Run Development Pattern Review
                    </button>
                </div>

                <div class="card-panel mb-4" style="background: var(--bg-main); padding: 14px 18px; border-radius: 14px;">
                    <span class="text-xs text-muted font-bold" style="text-transform: uppercase;">Review Readiness Checklist</span>
                    <div style="display: flex; gap: 16px; flex-wrap: wrap; margin-top: 6px; font-size: 13px;">
                        <span>Age/DOB: <strong>${d.date_of_birth ? '✓' : '○'}</strong></span>
                        <span>Development Milestones: <strong>${milestoneCount > 0 ? '✓' : '○'}</strong> (${milestoneCount})</span>
                        <span>Height History: <strong>${heightCount >= 2 ? '✓' : '○'}</strong> (${heightCount})</span>
                        <span>Menstrual Context: <strong>${d.menarche_info && d.menarche_info.has_menstruation_logged ? '✓' : '○'}</strong></span>
                    </div>
                </div>

                <div class="card-panel mb-4" style="border-left: 5px solid ${resultCategory.includes('Recommended') ? '#B45309' : (resultCategory.includes('Earlier') ? '#C96C89' : 'var(--blue-accent)')};">
                    <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Evaluated Category</span>
                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin: 4px 0 8px 0;">${resultCategory}</h3>
                    <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.6;">${summaryText}</p>
                </div>

                <div class="mb-4">
                    <h4 style="font-size: 15px; font-weight: 800; margin-bottom: 10px; color: var(--text-main);">Why am I seeing this? (Contributing Stored Factors)</h4>
                    ${factors.length === 0 ? `
                        <p class="text-sm text-muted">No contributing factors compiled yet. Click "Run Development Pattern Review" above to evaluate.</p>
                    ` : `
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            ${factors.map(f => `
                                <div style="display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 10px; font-size: 13px; color: var(--text-main);">
                                    <span>•</span>
                                    <span>${f}</span>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>

                <div class="card-panel" style="background: var(--bg-card); border-radius: 16px; padding: 22px 26px;">
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 6px; color: var(--text-main);">Consider a Pediatric Health Review</h4>
                    <p style="font-size: 13.5px; color: var(--text-secondary); line-height: 1.6; margin-bottom: 16px;">
                        Some of the timing or progression you recorded may be useful to discuss with a pediatrician or pediatric endocrinologist.
                    </p>
                    <div style="display: flex; flex-wrap: wrap; gap: 10px;">
                        <button class="btn btn-secondary btn-sm" onclick="window.EarlyPubertyManager.openPediatricSummaryModal()">📄 Prepare Pediatric Summary</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.EarlyPubertyManager.switchTab('timeline')">⏱️ View Timeline</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.EarlyPubertyManager.openAddGrowthModal()">+ Add Height</button>
                        <button class="btn btn-secondary btn-sm" onclick="window.EarlyPubertyManager.openAddMilestoneModal()">+ Add Milestone</button>
                        <button class="btn btn-primary btn-sm" onclick="window.navigateToRoute('ai-assistant')">💬 Ask FemiAI</button>
                    </div>
                </div>
            </div>
        `;
    },

    runReview: async function () {
        if (!window.ApiClient) return;
        if (window.UI) window.UI.showToast('Reviewing recorded development information...', 'info');
        try {
            const res = await window.ApiClient.post('/early-puberty/evaluate', {});
            if (window.UI) window.UI.showToast('Development Pattern Review complete! 👍', 'success');
            await this.loadData();
            this.switchTab('review');
        } catch (e) {
            console.error('[EarlyPubertyManager] Evaluate error:', e);
            if (window.UI) window.UI.showToast('Evaluation error: ' + (e.message || ''), 'error');
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 5. REVIEW HISTORY TAB
    // ─────────────────────────────────────────────────────────────
    buildHistoryHTML: function () {
        const history = this.historyData || [];
        const docs = this.documentsData || [];

        return `
            <div class="card-panel mb-4">
                <div class="flex-between flex-wrap mb-3" style="gap: 12px;">
                    <div>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Development Review History</h3>
                        <p class="text-sm text-secondary">History of saved Early Puberty Development Pattern reviews over time.</p>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-secondary btn-sm" onclick="window.EarlyPubertyManager.openDocumentUploadModal()">
                            📁 Medical Documents (${docs.length})
                        </button>
                        ${history.length >= 2 ? `
                            <button class="btn btn-primary btn-sm" onclick="window.EarlyPubertyManager.openCompareModal()">
                                📊 Compare Reviews
                            </button>
                        ` : ''}
                    </div>
                </div>

                ${history.length === 0 ? `
                    <p class="text-sm text-muted">No historical review snapshots stored yet. Click "Run Pattern Review" under Pattern Review tab to generate one.</p>
                ` : `
                    <div style="display: flex; flex-direction: column; gap: 12px;">
                        ${history.map(h => `
                            <div class="card-panel" style="padding: 16px 20px; border-left: 4px solid var(--pink-primary);">
                                <div class="flex-between flex-wrap" style="gap: 10px;">
                                    <div>
                                        <div class="text-xs text-muted">Review Date: <strong>${h.assessment_date}</strong> • Ruleset: ${h.model_version}</div>
                                        <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin-top: 4px;">${h.result_classification}</h4>
                                        <p class="text-sm text-secondary mt-1">${h.summary_text}</p>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <button class="btn btn-secondary btn-sm" style="font-size: 11px;" onclick="window.EarlyPubertyManager.openViewDetailsModal(${h.id})">View Details</button>
                                        <button class="btn btn-secondary btn-sm" style="font-size: 11px; color: var(--status-red);" onclick="window.EarlyPubertyManager.confirmDeleteHistory(${h.id})">Delete</button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        `;
    },

    // ─────────────────────────────────────────────────────────────
    // 6-STEP GUIDED DEVELOPMENT REVIEW WIZARD
    // ─────────────────────────────────────────────────────────────
    startReviewWizard: function () {
        this.reviewWizardStep = 1;
        this.renderReviewWizardModal();
    },

    renderReviewWizardModal: function () {
        let existingModal = document.getElementById('ep-wizard-modal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-wizard-modal';

        const step = this.reviewWizardStep;
        const totalSteps = 6;
        const progressPct = Math.round((step / totalSteps) * 100);

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 660px; padding: 32px; border-radius: 24px;">
                <div class="flex-between mb-2">
                    <div>
                        <span class="text-xs text-muted font-bold" style="text-transform: uppercase;">Guided Screening • Step ${step} of ${totalSteps}</span>
                        <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-top: 2px;">Development Review</h3>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="window.EarlyPubertyManager.saveAndExitWizard()">Save & Exit</button>
                </div>

                <!-- Stepper Progress Bar -->
                <div style="height: 6px; background: var(--border-color); border-radius: 3px; overflow: hidden; margin-bottom: 24px;">
                    <div style="height: 100%; width: ${progressPct}%; background: linear-gradient(90deg, var(--pink-primary), var(--blue-accent)); transition: width 0.3s ease;"></div>
                </div>

                <!-- Dynamic Step Content -->
                <div id="ep-wizard-step-body" class="mb-4">
                    ${this.getWizardStepHTML(step)}
                </div>

                <!-- Navigation Bar -->
                <div class="flex-between mt-4" style="border-top: 1px solid var(--border-color); padding-top: 16px;">
                    ${step > 1 ? `
                        <button class="btn btn-secondary" onclick="window.EarlyPubertyManager.prevWizardStep()">← Back</button>
                    ` : '<div></div>'}

                    ${step < totalSteps ? `
                        <button class="btn btn-primary" onclick="window.EarlyPubertyManager.nextWizardStep()">Continue →</button>
                    ` : `
                        <button class="btn btn-primary" style="background: #059669; border-color: #059669;" onclick="window.EarlyPubertyManager.completeWizard()">Complete Assessment ✓</button>
                    `}
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    },

    getWizardStepHTML: function (step) {
        const d = this.reviewWizardAnswers || {};
        const user = this.data || {};

        switch (step) {
            case 1:
                return `
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">Step 1: Basic Details</h4>
                    <form id="ep-wstep-1">
                        <div class="form-group mb-3">
                            <label class="form-label">Person Completing This Review *</label>
                            <select class="form-control" name="reviewer_role">
                                <option value="Parent" ${d.reviewer_role === 'Parent' ? 'selected' : ''}>Parent</option>
                                <option value="Guardian" ${d.reviewer_role === 'Guardian' ? 'selected' : ''}>Guardian</option>
                                <option value="Young Person" ${d.reviewer_role === 'Young Person' ? 'selected' : ''}>Young Person</option>
                                <option value="Parent/Guardian together with young person" ${d.reviewer_role && d.reviewer_role.includes('together') ? 'selected' : ''}>Parent/Guardian together with young person</option>
                                <option value="Other" ${d.reviewer_role === 'Other' ? 'selected' : ''}>Other appropriate relationship</option>
                            </select>
                        </div>
                        <div class="form-group mb-3">
                            <label class="form-label">Child / Young Person Date of Birth *</label>
                            <input type="date" class="form-control" name="date_of_birth" value="${d.date_of_birth || user.date_of_birth || ''}" max="${new Date().toISOString().split('T')[0]}" required>
                        </div>
                        <div class="form-group mb-3">
                            <label class="form-label">Current Height (cm) (Optional)</label>
                            <input type="number" step="0.1" class="form-control" name="current_height_cm" value="${d.current_height_cm || (user.growth_records && user.growth_records.length ? user.growth_records[user.growth_records.length-1].height_cm : '')}" placeholder="e.g. 128.5">
                        </div>
                        <div class="form-group mb-3">
                            <label class="form-label">Current Weight (kg) (Optional)</label>
                            <input type="number" step="0.1" class="form-control" name="current_weight_kg" value="${d.current_weight_kg || ''}" placeholder="e.g. 25.0">
                        </div>
                    </form>
                `;
            case 2:
                return `
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 4px;">Step 2: Physical Changes Noticed</h4>
                    <p class="text-xs text-secondary mb-3">Select any physical development changes you have observed over time.</p>
                    
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                        ${[
                            { id: 'm_breast', label: 'Breast development noticed', icon: '🌸' },
                            { id: 'm_pubic', label: 'Pubic hair noticed', icon: '🌱' },
                            { id: 'm_underarm', label: 'Underarm hair noticed', icon: '🌿' },
                            { id: 'm_odor', label: 'Adult-type body odor noticed', icon: '✨' },
                            { id: 'm_acne', label: 'Acne / oily skin noticed', icon: '💧' },
                            { id: 'm_spurt', label: 'Noticeable growth spurt noticed', icon: '📈' },
                            { id: 'm_menstruation', label: 'Menstruation started (First Period)', icon: '🩸' }
                        ].map(c => `
                            <div class="card-panel ep-select-card ${d[c.id] ? 'selected' : ''}" style="padding: 12px 16px;" onclick="window.EarlyPubertyManager.toggleWizardCategory('${c.id}')">
                                <div style="display: flex; align-items: center; justify-content: space-between;">
                                    <div style="display: flex; align-items: center; gap: 10px;">
                                        <span>${c.icon}</span>
                                        <span style="font-size: 14px; font-weight: 700;">${c.label}</span>
                                    </div>
                                    <input type="checkbox" id="chk_${c.id}" ${d[c.id] ? 'checked' : ''} onclick="event.stopPropagation();">
                                </div>
                                <div id="opt_${c.id}" style="display: ${d[c.id] ? 'block' : 'none'}; margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-color);">
                                    <label class="text-xs font-bold">When was this first noticed?</label>
                                    <select class="form-control mt-1" id="tf_${c.id}">
                                        <option value="Recently">Recently (within past month)</option>
                                        <option value="1–3 months ago">1–3 months ago</option>
                                        <option value="3–6 months ago">3–6 months ago</option>
                                        <option value="6–12 months ago">6–12 months ago</option>
                                        <option value="More than 1 year ago">More than 1 year ago</option>
                                        <option value="Not Sure">Not Sure</option>
                                    </select>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            case 3:
                return `
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">Step 3: Progression Rate</h4>
                    <form id="ep-wstep-3">
                        <div class="form-group mb-3">
                            <label class="form-label">How have these changes progressed overall? *</label>
                            <select class="form-control" name="progression_overall">
                                <option value="Very slowly" ${d.progression_overall === 'Very slowly' ? 'selected' : ''}>Very slowly</option>
                                <option value="Gradually" ${d.progression_overall === 'Gradually' ? 'selected' : ''}>Gradually over time</option>
                                <option value="Quickly" ${d.progression_overall === 'Quickly' ? 'selected' : ''}>Quickly / noticeably progressing</option>
                                <option value="Not sure" ${d.progression_overall === 'Not sure' ? 'selected' : ''}>Not sure</option>
                            </select>
                        </div>
                        <div class="form-group mb-3">
                            <label class="form-label">Have you noticed a rapid increase in height? *</label>
                            <select class="form-control" name="rapid_height_growth">
                                <option value="No" ${d.rapid_height_growth === 'No' ? 'selected' : ''}>No</option>
                                <option value="Yes" ${d.rapid_height_growth === 'Yes' ? 'selected' : ''}>Yes — Noticeable growth spurt</option>
                                <option value="Not sure" ${d.rapid_height_growth === 'Not sure' ? 'selected' : ''}>Not sure</option>
                            </select>
                        </div>
                    </form>
                `;
            case 4:
                return `
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">Step 4: Health & Family Background</h4>
                    <form id="ep-wstep-4">
                        <div class="form-group mb-3">
                            <label class="form-label">Family History of Unusually Early Puberty?</label>
                            <select class="form-control" name="family_history">
                                <option value="No" ${d.family_history === 'No' ? 'selected' : ''}>No / None known</option>
                                <option value="Yes" ${d.family_history === 'Yes' ? 'selected' : ''}>Yes — Family member developed early</option>
                                <option value="Don't know" ${d.family_history === "Don't know" ? 'selected' : ''}>I don't know</option>
                            </select>
                        </div>
                        <div class="form-group mb-3">
                            <label class="form-label">Current Medicines or Hormone Creams?</label>
                            <select class="form-control" name="current_medicines" onchange="document.getElementById('med_notes_wrap').style.display = this.value === 'Yes' ? 'block' : 'none';">
                                <option value="No" ${d.current_medicines === 'No' ? 'selected' : ''}>No</option>
                                <option value="Yes" ${d.current_medicines === 'Yes' ? 'selected' : ''}>Yes</option>
                                <option value="Don't know" ${d.current_medicines === "Don't know" ? 'selected' : ''}>I don't know</option>
                            </select>
                        </div>
                        <div id="med_notes_wrap" style="display: ${d.current_medicines === 'Yes' ? 'block' : 'none'};" class="mb-3">
                            <label class="text-xs font-bold">Medication Details</label>
                            <input type="text" class="form-control mt-1" name="medication_details" value="${d.medication_details || ''}" placeholder="Medication name / details...">
                        </div>
                        <div class="form-group mb-3">
                            <label class="form-label">Previous Pediatric Consultation for Development?</label>
                            <select class="form-control" name="previous_consultation">
                                <option value="No" ${d.previous_consultation === 'No' ? 'selected' : ''}>No</option>
                                <option value="Yes" ${d.previous_consultation === 'Yes' ? 'selected' : ''}>Yes</option>
                                <option value="Don't know" ${d.previous_consultation === "Don't know" ? 'selected' : ''}>I don't know</option>
                            </select>
                        </div>
                    </form>
                `;
            case 5:
                return `
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">Step 5: Additional Symptoms</h4>
                    <p class="text-xs text-secondary mb-3">Please indicate if any of these additional symptoms have been experienced.</p>
                    <form id="ep-wstep-5">
                        ${[
                            { id: 'sym_headache', label: 'Severe or frequent headaches' },
                            { id: 'sym_vision', label: 'Vision changes or double vision' },
                            { id: 'sym_mood', label: 'Significant mood changes' },
                            { id: 'sym_sleep', label: 'Sleep disturbances' },
                            { id: 'sym_seizures', label: 'Seizures or neurological concerns' }
                        ].map(s => `
                            <div class="form-group mb-2">
                                <label class="form-label" style="font-size: 13px;">${s.label}</label>
                                <select class="form-control" name="${s.id}">
                                    <option value="Not present" ${d[s.id] === 'Not present' ? 'selected' : ''}>Not present</option>
                                    <option value="Present" ${d[s.id] === 'Present' ? 'selected' : ''}>Present</option>
                                    <option value="Not sure" ${d[s.id] === 'Not sure' ? 'selected' : ''}>Not sure</option>
                                </select>
                            </div>
                        `).join('')}
                    </form>
                `;
            case 6:
                return `
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">Step 6: Review Before Completing</h4>
                    <p class="text-xs text-secondary mb-3">Confirm your information below to complete the Development Review.</p>
                    
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                        <div style="background: var(--bg-main); padding: 12px 16px; border-radius: 10px;">
                            <strong>Completing As:</strong> ${d.reviewer_role || 'Parent/Guardian'} • 
                            <strong>DOB:</strong> ${d.date_of_birth || 'Not set'}
                        </div>
                        <div style="background: var(--bg-main); padding: 12px 16px; border-radius: 10px;">
                            <strong>Progression Rate:</strong> ${d.progression_overall || 'Gradually'} • 
                            <strong>Family History:</strong> ${d.family_history || 'No'}
                        </div>
                    </div>
                `;
            default:
                return '';
        }
    },

    toggleWizardCategory: function (catId) {
        const chk = document.getElementById(`chk_${catId}`);
        if (chk) {
            chk.checked = !chk.checked;
            this.reviewWizardAnswers[catId] = chk.checked;
            const wrap = document.getElementById(`opt_${catId}`);
            if (wrap) wrap.style.display = chk.checked ? 'block' : 'none';
            const card = chk.closest('.ep-select-card');
            if (card) card.classList.toggle('selected', chk.checked);
        }
    },

    nextWizardStep: function () {
        this.saveCurrentWizardStepData();
        if (this.reviewWizardStep < 6) {
            this.reviewWizardStep++;
            this.renderReviewWizardModal();
            this.syncDraftToBackend();
        }
    },

    prevWizardStep: function () {
        this.saveCurrentWizardStepData();
        if (this.reviewWizardStep > 1) {
            this.reviewWizardStep--;
            this.renderReviewWizardModal();
        }
    },

    saveCurrentWizardStepData: function () {
        const form = document.querySelector('#ep-wizard-modal form');
        if (form) {
            const fd = new FormData(form);
            for (let [k, v] of fd.entries()) {
                this.reviewWizardAnswers[k] = v;
            }
        }
    },

    syncDraftToBackend: async function () {
        if (!window.ApiClient) return;
        try {
            await window.ApiClient.post('/early-puberty/review/draft', {
                current_step: this.reviewWizardStep,
                step_data: this.reviewWizardAnswers
            });
        } catch (e) {
            console.warn('[EarlyPubertyManager] Sync draft error:', e);
        }
    },

    saveAndExitWizard: async function () {
        this.saveCurrentWizardStepData();
        await this.syncDraftToBackend();
        const modal = document.getElementById('ep-wizard-modal');
        if (modal) modal.remove();
        if (window.UI) window.UI.showToast('Review draft saved! You can resume anytime.', 'info');
        await this.loadData();
    },

    completeWizard: async function () {
        this.saveCurrentWizardStepData();
        if (window.UI) window.UI.showToast('Submitting review & evaluating pattern...', 'info');

        const changes = [];
        if (this.reviewWizardAnswers.m_breast) changes.push({ type: 'Breast development noticed', first_noticed_date: new Date().toISOString().split('T')[0] });
        if (this.reviewWizardAnswers.m_pubic) changes.push({ type: 'Pubic hair noticed', first_noticed_date: new Date().toISOString().split('T')[0] });
        if (this.reviewWizardAnswers.m_underarm) changes.push({ type: 'Underarm hair noticed', first_noticed_date: new Date().toISOString().split('T')[0] });
        if (this.reviewWizardAnswers.m_odor) changes.push({ type: 'Adult-type body odor noticed', first_noticed_date: new Date().toISOString().split('T')[0] });
        if (this.reviewWizardAnswers.m_acne) changes.push({ type: 'Acne / oily skin noticed', first_noticed_date: new Date().toISOString().split('T')[0] });
        if (this.reviewWizardAnswers.m_spurt) changes.push({ type: 'Noticeable growth spurt noticed', first_noticed_date: new Date().toISOString().split('T')[0] });
        if (this.reviewWizardAnswers.m_menstruation) changes.push({ type: 'Menstruation started (First Period)', first_noticed_date: new Date().toISOString().split('T')[0], is_menarche_confirmed: true });

        const payload = {
            answers: {
                ...this.reviewWizardAnswers,
                development_changes: changes
            }
        };

        try {
            await window.ApiClient.post('/early-puberty/review/complete', payload);
            const modal = document.getElementById('ep-wizard-modal');
            if (modal) modal.remove();
            if (window.UI) window.UI.showToast('Development Review complete! 👍', 'success');
            await this.loadData();
            this.switchTab('review');
        } catch (e) {
            console.error('[EarlyPubertyManager] Complete wizard error:', e);
            if (window.UI) window.UI.showToast('Error completing review: ' + (e.message || ''), 'error');
        }
    },

    // ─────────────────────────────────────────────────────────────
    // MONTHLY CHECK-IN MODAL
    // ─────────────────────────────────────────────────────────────
    openMonthlyCheckinModal: function () {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-checkin-modal';

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 480px; padding: 28px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">📅 Monthly Check-in</h3>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('ep-checkin-modal').remove()">✕</button>
                </div>
                <p class="text-sm text-secondary mb-4">Has anything changed since your last update?</p>

                <form onsubmit="event.preventDefault(); window.EarlyPubertyManager.submitMonthlyCheckin(this);">
                    <div class="form-group mb-3">
                        <label class="form-label">Check-in Status *</label>
                        <select class="form-control" name="change_type" required>
                            <option value="No changes">No changes — Development stable</option>
                            <option value="New development change">New physical development change noticed</option>
                            <option value="Existing change progressed">Existing milestone progressed</option>
                            <option value="Height / weight updated">Height or weight updated</option>
                            <option value="Period started">Period / spotting observed</option>
                            <option value="New symptom">New symptom observed</option>
                            <option value="Add note">Add monthly progress note</option>
                        </select>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Check-in Notes</label>
                        <textarea class="form-control" name="notes" rows="3" placeholder="Brief 30-second progress note..."></textarea>
                    </div>

                    <div class="flex-between mt-4">
                        <button type="button" class="btn btn-secondary" onclick="document.getElementById('ep-checkin-modal').remove()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Save Check-in</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    },

    submitMonthlyCheckin: async function (form) {
        const fd = new FormData(form);
        const payload = {
            change_type: fd.get('change_type'),
            notes: fd.get('notes')
        };
        try {
            await window.ApiClient.post('/early-puberty/checkin', payload);
            if (window.UI) window.UI.showToast('Monthly check-in saved 👍', 'success');
            const modal = document.getElementById('ep-checkin-modal');
            if (modal) modal.remove();
            await this.loadData();
        } catch (e) {
            console.error('[EarlyPubertyManager] Submit checkin error:', e);
        }
    },

    // ─────────────────────────────────────────────────────────────
    // MEDICAL DOCUMENTS MODAL & UPLOAD
    // ─────────────────────────────────────────────────────────────
    openDocumentUploadModal: function () {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-doc-modal';
        const docs = this.documentsData || [];

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 560px; padding: 28px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">📁 Medical Documents</h3>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('ep-doc-modal').remove()">✕</button>
                </div>
                <p class="text-sm text-secondary mb-3">Attach pediatric consultation notes, lab reports, or growth charts.</p>

                <form onsubmit="event.preventDefault(); window.EarlyPubertyManager.submitDocumentUpload(this);" class="mb-4">
                    <div class="form-group mb-2">
                        <label class="form-label">Document Type *</label>
                        <select class="form-control" name="doc_type" required>
                            <option value="Pediatric Consultation Note">Pediatric Consultation Note</option>
                            <option value="Growth Chart Record">Growth Chart Record</option>
                            <option value="Hormonal Lab Report">Hormonal Lab Report</option>
                            <option value="Prescription Note">Prescription Note</option>
                            <option value="Other">Other Document</option>
                        </select>
                    </div>
                    <div class="form-group mb-2">
                        <label class="form-label">Filename / Reference *</label>
                        <input type="text" class="form-control" name="filename" placeholder="e.g. Pediatric_Growth_Report_2026.pdf" required>
                    </div>
                    <div class="form-group mb-3">
                        <label class="form-label">Description / Notes</label>
                        <input type="text" class="form-control" name="description" placeholder="Optional notes...">
                    </div>
                    <button type="submit" class="btn btn-primary btn-sm">+ Add Document Record</button>
                </form>

                <h4 style="font-size: 14px; font-weight: 800; margin-bottom: 8px;">Uploaded Documents (${docs.length})</h4>
                ${docs.length === 0 ? `
                    <p class="text-xs text-muted">No medical documents attached yet.</p>
                ` : `
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                        ${docs.map(d => `
                            <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: var(--bg-main); border-radius: 8px; font-size: 13px;">
                                <div>
                                    <strong>${d.filename}</strong> <span class="text-xs text-muted">(${d.doc_type})</span>
                                </div>
                                <button class="btn btn-secondary btn-sm" style="font-size: 10px; color: var(--status-red);" onclick="window.EarlyPubertyManager.deleteDocument(${d.id})">Delete</button>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        `;
        document.body.appendChild(modal);
    },

    submitDocumentUpload: async function (form) {
        const fd = new FormData(form);
        const payload = {
            doc_type: fd.get('doc_type'),
            filename: fd.get('filename'),
            description: fd.get('description')
        };
        try {
            await window.ApiClient.post('/early-puberty/documents', payload);
            if (window.UI) window.UI.showToast('Document record attached 👍', 'success');
            const modal = document.getElementById('ep-doc-modal');
            if (modal) modal.remove();
            await this.loadData();
            this.openDocumentUploadModal();
        } catch (e) {
            console.error('[EarlyPubertyManager] Submit doc error:', e);
        }
    },

    deleteDocument: async function (id) {
        try {
            await window.ApiClient.delete(`/early-puberty/documents/${id}`);
            if (window.UI) window.UI.showToast('Document record deleted', 'info');
            const modal = document.getElementById('ep-doc-modal');
            if (modal) modal.remove();
            await this.loadData();
            this.openDocumentUploadModal();
        } catch (e) {
            console.error('[EarlyPubertyManager] Delete doc error:', e);
        }
    },

    // ─────────────────────────────────────────────────────────────
    // COMMON MODALS & FORMS
    // ─────────────────────────────────────────────────────────────
    openUpdateDOBModal: function () {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-dob-modal';
        const currentDOB = (this.data && this.data.date_of_birth) ? this.data.date_of_birth : '';

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 440px; padding: 28px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">📅 Set Date of Birth</h3>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('ep-dob-modal').remove()">✕</button>
                </div>
                <p class="text-sm text-secondary mb-4">Set the child or young person's Date of Birth for accurate age calculations.</p>

                <form onsubmit="event.preventDefault(); window.EarlyPubertyManager.submitDOBForm(this);">
                    <div class="form-group mb-3">
                        <label class="form-label">Date of Birth *</label>
                        <input type="date" class="form-control" name="date_of_birth" value="${currentDOB}" max="${new Date().toISOString().split('T')[0]}" required>
                    </div>

                    <div class="flex-between mt-4">
                        <button type="button" class="btn btn-secondary" onclick="document.getElementById('ep-dob-modal').remove()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Save Date of Birth</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    },

    submitDOBForm: async function (form) {
        const fd = new FormData(form);
        const dob = fd.get('date_of_birth');
        try {
            await window.ApiClient.post('/early-puberty/dob', { date_of_birth: dob });
            if (window.UI) window.UI.showToast('Date of Birth updated 👍', 'success');
            const modal = document.getElementById('ep-dob-modal');
            if (modal) modal.remove();
            await this.loadData();
        } catch (e) {
            console.error('[EarlyPubertyManager] Submit DOB error:', e);
            if (window.UI) window.UI.showToast('Error updating DOB: ' + (e.message || ''), 'error');
        }
    },

    openAddMilestoneModal: function () {
        this.editingMilestoneId = null;
        this.showMilestoneFormModal();
    },

    openEditMilestoneModal: function (id) {
        this.editingMilestoneId = id;
        const item = (this.data && this.data.milestones) ? this.data.milestones.find(m => m.id === id) : null;
        this.showMilestoneFormModal(item);
    },

    showMilestoneFormModal: function (item = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-milestone-modal';
        const today = new Date().toISOString().split('T')[0];

        const mType = item ? item.milestone_type : 'Breast development noticed';
        const mDate = item ? item.observed_date : today;
        const mFrame = item ? item.first_noticed_timeframe : 'Exact date known';
        const mProg = item ? item.progression : 'New';
        const mNotes = item ? item.notes || '' : '';
        const isMenarcheConf = item ? Boolean(item.is_menarche_confirmed) : false;

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 520px; padding: 28px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">${item ? 'Edit' : '+ Add'} Development Milestone</h3>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('ep-milestone-modal').remove()">✕</button>
                </div>
                <p class="text-sm text-secondary mb-4">Record observed physical development changes over time.</p>

                <form onsubmit="event.preventDefault(); window.EarlyPubertyManager.submitMilestoneForm(this);">
                    <div class="form-group mb-3">
                        <label class="form-label">Milestone / Physical Change Observed *</label>
                        <select class="form-control" name="milestone_type" id="ep-mtype-select" onchange="window.EarlyPubertyManager.toggleMenarcheConfirmField(this.value)" required>
                            <option value="Breast development noticed" ${mType === 'Breast development noticed' ? 'selected' : ''}>Breast development noticed</option>
                            <option value="Pubic hair noticed" ${mType.includes('Pubic') ? 'selected' : ''}>Pubic hair noticed</option>
                            <option value="Underarm hair noticed" ${mType.includes('Underarm') ? 'selected' : ''}>Underarm hair noticed</option>
                            <option value="Adult-type body odor noticed" ${mType.includes('odor') ? 'selected' : ''}>Adult-type body odor noticed</option>
                            <option value="Acne / oily skin noticed" ${mType.includes('Acne') ? 'selected' : ''}>Acne / oily skin noticed</option>
                            <option value="Noticeable growth spurt noticed" ${mType.includes('growth') ? 'selected' : ''}>Noticeable growth spurt noticed</option>
                            <option value="Menstruation started (First Period)" ${mType.includes('Menstruation') ? 'selected' : ''}>Menstruation started (First Period)</option>
                            <option value="Other development change" ${mType === 'Other development change' ? 'selected' : ''}>Other development change</option>
                        </select>
                    </div>

                    <div class="form-group mb-3" id="ep-menarche-confirm-group" style="display: ${mType.includes('Menstruation') ? 'block' : 'none'}; background: rgba(230,247,253,0.5); padding: 12px; border-radius: 10px; border: 1px solid var(--blue-soft);">
                        <label class="form-label" style="font-weight: 700;">Is this confirmed as the first-ever menstrual period?</label>
                        <select class="form-control" name="is_menarche_confirmed">
                            <option value="true" ${isMenarcheConf ? 'selected' : ''}>Yes — Confirmed first-ever period</option>
                            <option value="false" ${!isMenarcheConf ? 'selected' : ''}>No / Unsure</option>
                        </select>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Date Observed / First Noticed *</label>
                        <input type="date" class="form-control" name="observed_date" value="${mDate}" max="${today}" required>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">When was this first noticed?</label>
                        <select class="form-control" name="first_noticed_timeframe">
                            <option value="Exact date known" ${mFrame === 'Exact date known' ? 'selected' : ''}>Exact date known</option>
                            <option value="Within past month" ${mFrame === 'Within past month' ? 'selected' : ''}>Within past month</option>
                            <option value="3-6 months ago" ${mFrame === '3-6 months ago' ? 'selected' : ''}>3-6 months ago</option>
                            <option value="Approximate year known" ${mFrame === 'Approximate year known' ? 'selected' : ''}>Approximate year known</option>
                        </select>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Progression Rate</label>
                        <select class="form-control" name="progression">
                            <option value="New" ${mProg === 'New' ? 'selected' : ''}>New / Recently noticed</option>
                            <option value="Slowly progressing" ${mProg === 'Slowly progressing' ? 'selected' : ''}>Slowly progressing over time</option>
                            <option value="Noticeably progressing" ${mProg === 'Noticeably progressing' ? 'selected' : ''}>Noticeably progressing</option>
                            <option value="Stable / unchanged" ${mProg === 'Stable / unchanged' ? 'selected' : ''}>Stable / unchanged</option>
                            <option value="Unsure" ${mProg === 'Unsure' ? 'selected' : ''}>Unsure</option>
                        </select>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Optional Guardian Notes</label>
                        <textarea class="form-control" name="notes" rows="2" placeholder="Add any relevant notes or context...">${mNotes}</textarea>
                    </div>

                    <div class="flex-between mt-4">
                        <button type="button" class="btn btn-secondary" onclick="document.getElementById('ep-milestone-modal').remove()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Save Milestone</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    },

    toggleMenarcheConfirmField: function (val) {
        const group = document.getElementById('ep-menarche-confirm-group');
        if (group) {
            group.style.display = val.includes('Menstruation') ? 'block' : 'none';
        }
    },

    submitMilestoneForm: async function (form) {
        const fd = new FormData(form);
        const payload = {
            milestone_type: fd.get('milestone_type'),
            observed_date: fd.get('observed_date'),
            first_noticed_timeframe: fd.get('first_noticed_timeframe'),
            progression: fd.get('progression'),
            is_menarche_confirmed: fd.get('is_menarche_confirmed') === 'true',
            notes: fd.get('notes')
        };

        try {
            if (this.editingMilestoneId) {
                await window.ApiClient.put(`/early-puberty/milestones/${this.editingMilestoneId}`, payload);
                if (window.UI) window.UI.showToast('Milestone updated successfully 👍', 'success');
            } else {
                await window.ApiClient.post('/early-puberty/milestones', payload);
                if (window.UI) window.UI.showToast('Milestone saved successfully 👍', 'success');
            }
            const modal = document.getElementById('ep-milestone-modal');
            if (modal) modal.remove();
            await this.loadData();
            this.switchTab('timeline');
        } catch (e) {
            console.error('[EarlyPubertyManager] Submit milestone error:', e);
            if (window.UI) window.UI.showToast('Error saving milestone: ' + (e.message || ''), 'error');
        }
    },

    confirmDeleteMilestone: function (id) {
        this.showConfirmModal(
            'Delete Milestone Entry',
            'Are you sure you want to delete this development milestone event?',
            async () => {
                try {
                    await window.ApiClient.delete(`/early-puberty/milestones/${id}`);
                    if (window.UI) window.UI.showToast('Milestone deleted', 'info');
                    await this.loadData();
                } catch (e) {
                    console.error('[EarlyPubertyManager] Delete milestone error:', e);
                }
            }
        );
    },

    openAddGrowthModal: function () {
        this.editingGrowthId = null;
        this.showGrowthFormModal();
    },

    openEditGrowthModal: function (id) {
        this.editingGrowthId = id;
        const item = (this.data && this.data.growth_records) ? this.data.growth_records.find(g => g.id === id) : null;
        this.showGrowthFormModal(item);
    },

    showGrowthFormModal: function (item = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-growth-modal';
        const today = new Date().toISOString().split('T')[0];

        const gDate = item ? item.measurement_date : today;
        const gHeight = item ? item.height_cm : '';
        const gWeight = item ? (item.weight_kg || '') : '';
        const gSource = item ? item.source : 'User / Guardian Entered Height';
        const gNotes = item ? (item.notes || '') : '';

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 480px; padding: 28px;">
                <div class="flex-between mb-3">
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">${item ? 'Edit' : '+ Log'} Height Measurement</h3>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('ep-growth-modal').remove()">✕</button>
                </div>
                <p class="text-sm text-secondary mb-4">Record height measurement for annualized growth velocity calculation.</p>

                <form onsubmit="event.preventDefault(); window.EarlyPubertyManager.submitGrowthForm(this);">
                    <div class="form-group mb-3">
                        <label class="form-label">Measurement Date *</label>
                        <input type="date" class="form-control" name="measurement_date" value="${gDate}" max="${today}" required>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Height (cm) *</label>
                        <input type="number" step="0.1" min="50" max="220" class="form-control" name="height_cm" value="${gHeight}" placeholder="e.g. 128.5" required>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Weight (kg) (Optional)</label>
                        <input type="number" step="0.1" min="10" max="150" class="form-control" name="weight_kg" value="${gWeight}" placeholder="e.g. 25.0">
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Data Source</label>
                        <select class="form-control" name="source">
                            <option value="User / Guardian Entered Height" ${gSource.includes('User') ? 'selected' : ''}>User / Guardian Entered Height</option>
                            <option value="Pediatric Clinic Measurement" ${gSource.includes('Clinic') ? 'selected' : ''}>Pediatric Clinic Measurement</option>
                            <option value="School Physical Exam" ${gSource.includes('School') ? 'selected' : ''}>School Physical Exam</option>
                        </select>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Optional Notes</label>
                        <textarea class="form-control" name="notes" rows="2" placeholder="Optional notes...">${gNotes}</textarea>
                    </div>

                    <div class="flex-between mt-4">
                        <button type="button" class="btn btn-secondary" onclick="document.getElementById('ep-growth-modal').remove()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Save Measurement</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    },

    submitGrowthForm: async function (form) {
        const fd = new FormData(form);
        const heightVal = parseFloat(fd.get('height_cm'));
        if (isNaN(heightVal) || heightVal <= 40 || heightVal > 230) {
            if (window.UI) window.UI.showToast('Please enter a valid height measurement in cm', 'error');
            return;
        }

        const payload = {
            measurement_date: fd.get('measurement_date'),
            height_cm: heightVal,
            weight_kg: fd.get('weight_kg') ? parseFloat(fd.get('weight_kg')) : null,
            source: fd.get('source'),
            notes: fd.get('notes')
        };

        try {
            if (this.editingGrowthId) {
                await window.ApiClient.put(`/early-puberty/growth/${this.editingGrowthId}`, payload);
                if (window.UI) window.UI.showToast('Height measurement updated 👍', 'success');
            } else {
                await window.ApiClient.post('/early-puberty/growth', payload);
                if (window.UI) window.UI.showToast('Height measurement saved 👍', 'success');
            }
            const modal = document.getElementById('ep-growth-modal');
            if (modal) modal.remove();
            await this.loadData();
            this.switchTab('growth');
        } catch (e) {
            console.error('[EarlyPubertyManager] Submit growth error:', e);
            if (window.UI) window.UI.showToast('Error saving height: ' + (e.message || ''), 'error');
        }
    },

    confirmDeleteGrowth: function (id) {
        this.showConfirmModal(
            'Delete Height Measurement',
            'Are you sure you want to delete this height measurement record?',
            async () => {
                try {
                    await window.ApiClient.delete(`/early-puberty/growth/${id}`);
                    if (window.UI) window.UI.showToast('Height entry deleted', 'info');
                    await this.loadData();
                } catch (e) {
                    console.error('[EarlyPubertyManager] Delete growth error:', e);
                }
            }
        );
    },

    openPediatricSummaryModal: async function () {
        if (!window.ApiClient) return;
        try {
            const summary = await window.ApiClient.get('/early-puberty/health-summary');
            const modal = document.createElement('div');
            modal.className = 'modal-overlay';
            modal.id = 'ep-summary-modal';

            modal.innerHTML = `
                <div class="modal-card" style="max-width: 680px; padding: 32px; max-height: 85vh; overflow-y: auto;">
                    <div class="flex-between mb-3" style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
                        <div>
                            <span class="text-xs text-muted font-bold" style="text-transform: uppercase;">FemCare Pediatric Summary</span>
                            <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main);">Development & Growth Summary</h3>
                        </div>
                        <button class="btn btn-secondary btn-sm no-print" onclick="document.getElementById('ep-summary-modal').remove()">✕</button>
                    </div>

                    <div style="font-size: 13px; line-height: 1.6; color: var(--text-main);">
                        <div class="mb-3" style="background: var(--bg-main); padding: 12px 16px; border-radius: 10px;">
                            <div><strong>Patient Profile:</strong> ${summary.patient_info.full_name}</div>
                            <div><strong>Date of Birth:</strong> ${summary.patient_info.date_of_birth} (Current Age: ${summary.patient_info.current_age})</div>
                            <div><strong>Report Generated:</strong> ${summary.generated_at.split('T')[0]}</div>
                        </div>

                        <h4 style="font-size: 15px; font-weight: 800; margin: 14px 0 6px 0;">Development Milestones Timeline</h4>
                        ${(summary.milestones_timeline || []).map(m => `
                            <div style="padding: 6px 0; border-bottom: 1px dashed var(--border-color);">
                                <strong>${m.milestone_type}</strong> — Observed ${m.observed_date} (Age: ${m.age_at_event || 'N/A'}) [${m.progression}]
                            </div>
                        `).join('')}

                        <h4 style="font-size: 15px; font-weight: 800; margin: 16px 0 6px 0;">Height & Growth Velocity</h4>
                        <div>Latest Annualized Growth Velocity: <strong>${summary.growth_velocity.velocity_cm_yr ? `${summary.growth_velocity.velocity_cm_yr} cm/year` : 'N/A'}</strong></div>

                        <h4 style="font-size: 15px; font-weight: 800; margin: 16px 0 6px 0;">Latest Pattern Review Result</h4>
                        <div style="padding: 10px 14px; background: rgba(244,175,195,0.15); border-radius: 10px; font-weight: 700;">
                            ${summary.latest_review ? summary.latest_review.result_classification : 'Not Assessed Yet'}
                        </div>

                        <div class="mt-4 text-xs text-muted" style="border-top: 1px solid var(--border-color); padding-top: 10px;">
                            🛡️ <em>${summary.disclaimer}</em>
                        </div>
                    </div>

                    <div class="flex-between mt-4 no-print">
                        <button class="btn btn-secondary" onclick="window.print()">🖨️ Print / Save as PDF</button>
                        <button class="btn btn-secondary" onclick="window.navigateToRoute('ai-assistant')">💬 Ask FemiAI to Explain</button>
                        <button class="btn btn-primary" onclick="document.getElementById('ep-summary-modal').remove()">Done</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        } catch (e) {
            console.error('[EarlyPubertyManager] Summary modal error:', e);
        }
    },

    openViewDetailsModal: function (id) {
        const item = (this.historyData || []).find(h => h.id === id);
        if (!item) return;

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-details-modal';

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 580px; padding: 28px;">
                <div class="flex-between mb-3">
                    <div>
                        <span class="text-xs text-muted font-bold" style="text-transform: uppercase;">Saved Snapshot Details</span>
                        <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">${item.result_classification}</h3>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('ep-details-modal').remove()">✕</button>
                </div>
                
                <div style="font-size: 13px; line-height: 1.6;">
                    <div class="mb-3" style="background: var(--bg-main); padding: 10px 14px; border-radius: 10px;">
                        <div><strong>Assessment Date:</strong> ${item.assessment_date}</div>
                        <div><strong>Ruleset Version:</strong> ${item.model_version}</div>
                    </div>

                    <h4 style="font-size: 14px; font-weight: 800; margin-bottom: 6px;">Summary</h4>
                    <p class="text-secondary mb-3">${item.summary_text}</p>

                    <h4 style="font-size: 14px; font-weight: 800; margin-bottom: 6px;">Contributing Factors</h4>
                    <ul style="padding-left: 18px; color: var(--text-main);" class="mb-3">
                        ${(item.contributing_factors || []).map(f => `<li>${f}</li>`).join('')}
                    </ul>
                </div>

                <div class="flex-between mt-4">
                    <button class="btn btn-primary" onclick="document.getElementById('ep-details-modal').remove()">Close</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    openCompareModal: function () {
        const history = this.historyData || [];
        if (history.length < 2) return;

        const r1 = history[history.length - 1];
        const r2 = history[0];

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-compare-modal';

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 660px; padding: 32px;">
                <div class="flex-between mb-3" style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
                    <div>
                        <span class="text-xs text-muted font-bold" style="text-transform: uppercase;">FemCare Review Comparison</span>
                        <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main);">Compare Pattern Reviews</h3>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('ep-compare-modal').remove()">✕</button>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 13px;">
                    <div style="background: var(--bg-main); padding: 14px; border-radius: 12px; border: 1px solid var(--border-color);">
                        <span class="text-xs text-muted font-bold">PREVIOUS REVIEW (${r1.assessment_date})</span>
                        <h4 style="font-size: 15px; font-weight: 800; margin: 6px 0;">${r1.result_classification}</h4>
                        <p class="text-xs text-secondary">${r1.summary_text}</p>
                    </div>

                    <div style="background: rgba(244,175,195,0.15); padding: 14px; border-radius: 12px; border: 1px solid var(--pink-primary);">
                        <span class="text-xs text-primary font-bold">CURRENT REVIEW (${r2.assessment_date})</span>
                        <h4 style="font-size: 15px; font-weight: 800; margin: 6px 0;">${r2.result_classification}</h4>
                        <p class="text-xs text-secondary">${r2.summary_text}</p>
                    </div>
                </div>

                <div class="mt-4 flex-between">
                    <button class="btn btn-primary" onclick="document.getElementById('ep-compare-modal').remove()">Done</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    confirmDeleteHistory: function (id) {
        this.showConfirmModal(
            'Delete Review Snapshot',
            'Are you sure you want to delete this review history snapshot from your account records?',
            async () => {
                try {
                    await window.ApiClient.delete(`/early-puberty/history/${id}`);
                    if (window.UI) window.UI.showToast('Review history record deleted', 'info');
                    await this.loadData();
                } catch (e) {
                    console.error('[EarlyPubertyManager] Delete history error:', e);
                }
            }
        );
    },

    showConfirmModal: function (title, message, onConfirm) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'ep-confirm-modal';

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 420px; padding: 24px; text-align: center;">
                <div style="font-size: 32px; margin-bottom: 8px;">⚠️</div>
                <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">${title}</h3>
                <p class="text-sm text-secondary mb-4">${message}</p>
                <div style="display: flex; gap: 10px; justify-content: center;">
                    <button class="btn btn-secondary" onclick="document.getElementById('ep-confirm-modal').remove()">Cancel</button>
                    <button class="btn btn-primary" style="background: var(--status-red); border-color: var(--status-red);" id="ep-confirm-act-btn">Confirm Delete</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        document.getElementById('ep-confirm-act-btn').onclick = async () => {
            modal.remove();
            await onConfirm();
        };
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.EarlyPubertyManager.init();
});