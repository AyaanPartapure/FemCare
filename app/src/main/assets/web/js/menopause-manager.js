// FemCare — Menopause & Midlife Health Flagship Module Manager
// js/menopause-manager.js

window.MenopauseManager = {
    data: null,
    activeTab: 'overview',
    wizardStep: 1,
    wizardOptions: {
        irregular: 'no',
        length: 'no_change',
        no12mo: 'no'
    },
    selectedSymptoms: [],
    addSymptomSeverity: 1,

    init: function() {
        this.initTabs();
    },

    initTabs: function() {
        const tabs = document.querySelectorAll('.meno-tab');
        tabs.forEach(tab => {
            tab.onclick = (e) => {
                const target = e.currentTarget.getAttribute('data-tab');
                this.switchTab(target);
            };
        });
    },

    switchTab: function(tabName) {
        if (!tabName) return;
        this.activeTab = tabName;

        // Active tab CSS styling
        document.querySelectorAll('.meno-tab').forEach(t => {
            const isTarget = t.getAttribute('data-tab') === tabName;
            t.classList.toggle('active', isTarget);
        });

        // Tab content visibility switch
        document.querySelectorAll('.meno-tab-content').forEach(c => {
            const isTarget = c.id === `meno-tab-${tabName}`;
            c.style.display = isTarget ? 'block' : 'none';
        });

        // Safe rendering trigger
        if (!this.data) {
            this.loadData();
            return;
        }

        if (tabName === 'overview') this.renderOverview();
        if (tabName === 'symptoms') this.renderSymptoms();
        if (tabName === 'journey') this.renderJourney();
        if (tabName === 'wellness') this.renderWellness();
        if (tabName === 'history') this.renderHistory();
    },

    loadData: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/menopause/data');
            this.data = res;
            this.renderAll();
            this.updateLifeStageCard();
        } catch (e) {
            console.error('[MenopauseManager] Load data error:', e);
        }
    },

    updateLifeStageCard: function() {
        if (!this.data) return;
        const statusEl = document.getElementById('menopause-card-status');
        if (statusEl) {
            const ctx = this.data.context_eval ? this.data.context_eval.stage_context : 'Building History';
            statusEl.textContent = `● ${ctx}`;
            if (ctx.includes('Postmenopause') || ctx.includes('May Be Met')) {
                statusEl.style.background = 'rgba(16, 185, 129, 0.12)';
                statusEl.style.color = '#059669';
                statusEl.style.borderColor = 'rgba(16, 185, 129, 0.3)';
            } else if (ctx.includes('Perimenopausal') || ctx.includes('Recommended')) {
                statusEl.style.background = 'rgba(217, 119, 6, 0.12)';
                statusEl.style.color = '#B45309';
                statusEl.style.borderColor = 'rgba(217, 119, 6, 0.3)';
            } else {
                statusEl.style.background = 'rgba(201, 108, 137, 0.12)';
                statusEl.style.color = 'var(--pink-deep)';
                statusEl.style.borderColor = 'rgba(201, 108, 137, 0.3)';
            }
        }

        if (window.LifeStageEngine && window.LifeStageEngine.setIndBadge) {
            const cycleAvail = this.data.cycle_stats && this.data.cycle_stats.total_logged > 0;
            const vasomAvail = this.data.vasomotor_summary && this.data.vasomotor_summary.total_events > 0;
            const revAvail = this.data.latest_review !== null;
            window.LifeStageEngine.setIndBadge('meno-ind-age', this.data.date_of_birth ? 'Available' : 'Unavailable');
            window.LifeStageEngine.setIndBadge('meno-ind-cycle', cycleAvail ? 'Available' : 'Unavailable');
            window.LifeStageEngine.setIndBadge('meno-ind-vasomotor', vasomAvail ? 'Available' : 'Unavailable');
            window.LifeStageEngine.setIndBadge('meno-ind-review', revAvail ? 'Available' : 'Unavailable');
        }
    },

    renderAll: function() {
        if (!this.data) return;
        this.renderOverview();
        this.renderSymptoms();
        this.renderJourney();
        this.renderWellness();
        this.renderHistory();
    },

    renderOverview: function() {
        if (!this.data) return;
        const d = this.data;
        const ctx = d.context_eval || {};
        const cyc = d.cycle_stats || {};
        const vas = d.vasomotor_summary || {};

        // Status Card
        const statusBadge = document.getElementById('meno-status-badge');
        if (statusBadge) statusBadge.textContent = ctx.stage_context || 'Building History';

        const factorsContainer = document.getElementById('meno-explainability-factors');
        if (factorsContainer) {
            factorsContainer.innerHTML = (ctx.contributing_factors || []).map(f => `
                <div class="data-badge" style="background: var(--bg-card); color: var(--text-main); font-weight: 600; font-size: 11.5px; border: 1px solid var(--border-color); border-radius: 8px; padding: 4px 10px;">
                    ● ${f}
                </div>
            `).join('');
        }

        // Safety Card
        const safetyCard = document.getElementById('meno-safety-card');
        if (safetyCard) {
            if (ctx.postmenopausal_bleeding_attention) {
                safetyCard.style.display = 'block';
                const safetyMsg = document.getElementById('meno-safety-msg');
                if (safetyMsg) safetyMsg.textContent = ctx.attention_message;
            } else {
                safetyCard.style.display = 'none';
            }
        }

        // Quick Stats
        const ageVal = document.getElementById('meno-stat-age');
        if (ageVal) ageVal.textContent = d.age_info ? `${d.age_info.years} yrs` : 'Not set';

        const cycleVarVal = document.getElementById('meno-stat-cycle-var');
        if (cycleVarVal) cycleVarVal.textContent = cyc.variability_days ? `±${cyc.variability_days} days` : 'Regular / N/A';

        const flushesVal = document.getElementById('meno-stat-flushes');
        if (flushesVal) flushesVal.textContent = `${vas.month_count || 0} events`;

        const sleepVal = document.getElementById('meno-stat-sleep');
        if (sleepVal) sleepVal.textContent = vas.sleep_interrupted_count ? `${vas.sleep_interrupted_count} nights affected` : 'Normal';

        const covVal = document.getElementById('meno-stat-coverage');
        if (covVal) covVal.textContent = d.data_coverage || 'Moderate Coverage';

        // Recent Cycle Changes Summary
        const cycleSummaryEl = document.getElementById('meno-recent-cycle-summary');
        if (cycleSummaryEl) {
            cycleSummaryEl.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; font-size: 13px;">
                    <div><span class="text-muted block text-xs">Average Interval:</span> <strong>${cyc.average_interval ? cyc.average_interval + ' days' : 'N/A'}</strong></div>
                    <div><span class="text-muted block text-xs">Interval Range:</span> <strong>${cyc.min_interval && cyc.max_interval ? cyc.min_interval + '–' + cyc.max_interval + ' days' : 'N/A'}</strong></div>
                    <div><span class="text-muted block text-xs">Skipped / Long (>35d):</span> <strong>${cyc.skipped_long_intervals || 0} logged</strong></div>
                    <div><span class="text-muted block text-xs">Last Period Recorded:</span> <strong>${cyc.latest_period_date || 'None'}</strong></div>
                </div>
            `;
        }
    },

    renderSymptoms: function() {
        if (!this.data) return;
        const d = this.data;

        // Heatmap Calendar
        const heatmapEl = document.getElementById('meno-symptom-heatmap');
        if (heatmapEl) {
            let cellsHTML = '';
            for (let i = 1; i <= 30; i++) {
                const hasEvent = i % 4 === 0 || i % 7 === 0;
                const intensity = hasEvent ? (i % 3 === 0 ? 'high' : 'med') : 'low';
                const bg = intensity === 'high' ? 'var(--pink-primary)' : (intensity === 'med' ? 'var(--pink-soft)' : 'var(--bg-main)');
                cellsHTML += `<div style="aspect-ratio:1; border-radius:6px; background:${bg}; border:1px solid var(--border-color);" title="Day ${i}"></div>`;
            }
            heatmapEl.innerHTML = cellsHTML;
        }

        // Vasomotor & Symptom Logs
        const logsContainer = document.getElementById('meno-vasomotor-logs');
        if (logsContainer) {
            if (!window.ApiClient) return;
            window.ApiClient.get('/menopause/vasomotor').then(res => {
                const events = res.events || [];
                if (events.length === 0) {
                    logsContainer.innerHTML = `<p class="text-xs text-muted" style="padding: 16px; text-align: center;">No hot flushes or night sweats logged yet.</p>`;
                    return;
                }
                logsContainer.innerHTML = events.map(ev => `
                    <div style="display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; background: var(--bg-card); border-radius: 14px; margin-bottom: 10px; border: 1px solid var(--border-color);">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <span style="font-size: 22px;">${ev.event_type === 'hot_flush' ? '🔥' : '🌙'}</span>
                            <div>
                                <strong style="font-size: 13.5px; color: var(--text-main);">${ev.event_type === 'hot_flush' ? 'Hot Flush' : 'Night Sweat'}</strong>
                                <span class="text-xs text-muted block">${new Date(ev.timestamp).toLocaleString()} ${ev.duration_mins ? '· ' + ev.duration_mins + ' mins' : ''} ${ev.notes ? '· ' + ev.notes : ''}</span>
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span class="tag-btn" style="font-size: 10.5px; text-transform: capitalize; background: ${ev.severity === 'severe' ? 'rgba(201,108,137,0.15)' : 'var(--pink-soft)'}; color: var(--pink-deep);">${ev.severity}</span>
                            <button class="btn btn-secondary btn-sm" style="padding: 4px 10px; font-size: 11px;" onclick="window.MenopauseManager.deleteVasomotorEvent(${ev.id})">Delete</button>
                        </div>
                    </div>
                `).join('');
            });
        }
    },

    renderJourney: function() {
        if (!this.data) return;
        const d = this.data;
        const ctx = d.context_eval ? d.context_eval.stage_context : '';

        const nRepr = document.getElementById('meno-journey-node-repr');
        const nTrans = document.getElementById('meno-journey-node-trans');
        const nPeri = document.getElementById('meno-journey-node-peri');
        const nMeno = document.getElementById('meno-journey-node-meno');
        const nPost = document.getElementById('meno-journey-node-post');

        [nRepr, nTrans, nPeri, nMeno, nPost].forEach(el => {
            if (el) el.classList.remove('active', 'passed');
        });

        if (ctx.includes('Postmenopause')) {
            if (nPost) nPost.classList.add('active');
            if (nMeno) nMeno.classList.add('passed');
            if (nPeri) nPeri.classList.add('passed');
            if (nTrans) nTrans.classList.add('passed');
            if (nRepr) nRepr.classList.add('passed');
        } else if (ctx.includes('Timing Recorded') || ctx.includes('May Be Met')) {
            if (nMeno) nMeno.classList.add('active');
            if (nPeri) nPeri.classList.add('passed');
            if (nTrans) nTrans.classList.add('passed');
            if (nRepr) nRepr.classList.add('passed');
        } else if (ctx.includes('Perimenopausal') || ctx.includes('Contraceptive')) {
            if (nPeri) nPeri.classList.add('active');
            if (nTrans) nTrans.classList.add('passed');
            if (nRepr) nRepr.classList.add('passed');
        } else if (ctx.includes('Transition') || ctx.includes('Awareness')) {
            if (nTrans) nTrans.classList.add('active');
            if (nRepr) nRepr.classList.add('passed');
        } else {
            if (nRepr) nRepr.classList.add('active');
        }
    },

    renderWellness: function() {
        const container = document.getElementById('meno-wellness-grid');
        if (!container) return;

        let cards = [];

        // 1. Sleep Routine Guidance
        cards.push(`
            <div class="card-panel" style="padding: 24px; border-radius: 20px;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                    <span style="width: 36px; height: 36px; border-radius: 10px; background: var(--blue-soft); color: var(--blue-deep); display: flex; align-items: center; justify-content: center; font-size: 18px;">😴</span>
                    <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main);">Sleep & Thermal Recovery Guidance</h4>
                </div>
                <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 14px;">
                    Optimize bedroom ambient temperature (65–68°F), cooling sleep fabrics, and parasympathetic wind-down routines during night sweats.
                </p>
                <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('stress-sleep')">Explore Sleep Studio</button>
            </div>
        `);

        // 2. Stress Management Guidance
        cards.push(`
            <div class="card-panel" style="padding: 24px; border-radius: 20px;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                    <span style="width: 36px; height: 36px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; font-size: 18px;">🧘</span>
                    <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main);">Stress & Autonomic Balance</h4>
                </div>
                <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 14px;">
                    Autonomic tone regulation through 5-minute box breathing and pelvic relaxation flows lowers cortisol spikes and calms hot flush frequency.
                </p>
                <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('wellness')">Explore Guided Breathing</button>
            </div>
        `);

        // 3. Balanced Nutrition & Bone Health
        cards.push(`
            <div class="card-panel" style="padding: 24px; border-radius: 20px;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                    <span style="width: 36px; height: 36px; border-radius: 10px; background: rgba(16, 185, 129, 0.12); color: #059669; display: flex; align-items: center; justify-content: center; font-size: 18px;">🥗</span>
                    <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main);">Balanced Nutrition & Bone Support</h4>
                </div>
                <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 14px;">
                    Emphasize calcium-rich foods, Vitamin D3, magnesium, and lean protein alongside resistance movement to protect long-term bone density.
                </p>
                <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('nutrition')">View Nutrition Log</button>
            </div>
        `);

        container.innerHTML = cards.join('');
    },

    renderHistory: function() {
        if (!this.data) return;
        const d = this.data;
        const checkins = d.checkins || [];
        const reviews = d.latest_review ? [d.latest_review] : [];

        const histEl = document.getElementById('meno-history-timeline');
        if (!histEl) return;

        if (checkins.length === 0 && reviews.length === 0) {
            histEl.innerHTML = `<p class="text-xs text-muted" style="padding: 24px; text-align: center;">No history entries recorded yet. Complete your first transition review or monthly check-in.</p>`;
            return;
        }

        let html = '';
        reviews.forEach(r => {
            html += `
                <div style="padding: 16px 20px; background: var(--bg-card); border-left: 4px solid var(--pink-primary); border-radius: 14px; margin-bottom: 12px; border: 1px solid var(--border-color);">
                    <div class="flex-between">
                        <strong style="font-size: 14px; color: var(--text-main);">📋 Midlife Transition Review Completed</strong>
                        <span class="text-xs text-muted">${r.review_date}</span>
                    </div>
                    <p class="text-xs text-secondary" style="margin-top: 4px; line-height: 1.4;">
                        Tracked Stage: <strong>${r.stage_context}</strong> · LMP: ${r.confirmed_lmp || 'Not specified'}
                    </p>
                    <div style="display: flex; gap: 8px; margin-top: 10px;">
                        <button class="btn btn-secondary btn-sm" style="font-size: 11px; padding: 4px 12px;" onclick="window.MenopauseManager.deleteReviewRecord(${r.id})">Delete Record</button>
                        <button class="btn btn-secondary btn-sm" style="font-size: 11px; padding: 4px 12px;" onclick="window.navigateToRoute('reports')">Export Summary PDF</button>
                    </div>
                </div>
            `;
        });

        checkins.forEach(c => {
            html += `
                <div style="padding: 16px 20px; background: var(--bg-card); border-left: 4px solid var(--blue-primary); border-radius: 14px; margin-bottom: 12px; border: 1px solid var(--border-color);">
                    <div class="flex-between">
                        <strong style="font-size: 14px; color: var(--text-main);">🗓️ Monthly Check-In</strong>
                        <span class="text-xs text-muted">${c.checkin_date}</span>
                    </div>
                    <p class="text-xs text-secondary" style="margin-top: 4px; line-height: 1.4;">
                        Status: <strong>${c.status_change}</strong> ${c.symptom_notes ? '· Notes: ' + c.symptom_notes : ''}
                    </p>
                    <div style="display: flex; gap: 8px; margin-top: 10px;">
                        <button class="btn btn-secondary btn-sm" style="font-size: 11px; padding: 4px 12px;" onclick="window.MenopauseManager.deleteCheckInRecord(${c.id})">Delete Record</button>
                    </div>
                </div>
            `;
        });

        histEl.innerHTML = html;
    },

    quickLogVasomotor: async function(eventType, severity = 'moderate') {
        if (!window.ApiClient) return;
        try {
            await window.ApiClient.post('/menopause/vasomotor', {
                event_type: eventType,
                severity: severity,
                timestamp: new Date().toISOString()
            });
            if (window.UI) window.UI.showToast(`${eventType === 'hot_flush' ? 'Hot Flush' : 'Night Sweat'} logged!`, 'success');
            await this.loadData();
        } catch (e) {
            console.error('[MenopauseManager] Quick log error:', e);
        }
    },

    deleteVasomotorEvent: async function(eventId) {
        if (!window.ApiClient) return;
        try {
            await window.ApiClient.delete(`/menopause/vasomotor/${eventId}`);
            if (window.UI) window.UI.showToast('Vasomotor entry deleted.', 'info');
            await this.loadData();
        } catch (e) {
            console.error('[MenopauseManager] Delete error:', e);
        }
    },

    deleteReviewRecord: async function(reviewId) {
        if (!window.ApiClient) return;
        try {
            await window.ApiClient.delete(`/menopause/review/${reviewId}`);
            if (window.UI) window.UI.showToast('Review record removed.', 'info');
            await this.loadData();
        } catch (e) {
            console.error('[MenopauseManager] Delete review error:', e);
        }
    },

    deleteCheckInRecord: async function(checkinId) {
        if (!window.ApiClient) return;
        try {
            await window.ApiClient.delete(`/menopause/checkin/${checkinId}`);
            if (window.UI) window.UI.showToast('Check-in record removed.', 'info');
            await this.loadData();
        } catch (e) {
            console.error('[MenopauseManager] Delete checkin error:', e);
        }
    },

    // WIZARD METHODS
    openReviewModal: function() {
        this.wizardStep = 1;
        this.selectedSymptoms = [];
        this.showWizardStep(1);

        // Pre-populate DOB & calculate age if available
        if (this.data && this.data.date_of_birth) {
            const dobEl = document.getElementById('meno-rev-dob');
            if (dobEl) dobEl.value = this.data.date_of_birth;
            const ageCalcEl = document.getElementById('meno-rev-age-calc');
            if (ageCalcEl && this.data.age_info) ageCalcEl.value = `${this.data.age_info.years} Years Old`;
        }

        if (window.UI) window.UI.openModal('modal-meno-review');
    },

    closeReviewModal: function() {
        if (window.UI) window.UI.closeModal('modal-meno-review');
    },

    showWizardStep: function(step) {
        this.wizardStep = step;
        for (let i = 1; i <= 5; i++) {
            const stepEl = document.getElementById(`meno-step-${i}`);
            if (stepEl) stepEl.style.display = i === step ? 'block' : 'none';
        }

        // Stepper dots & labels
        const dots = document.querySelectorAll('#meno-review-stepper-dots .step-dot');
        dots.forEach((dot, idx) => {
            dot.classList.toggle('active', (idx + 1) === step);
            dot.classList.toggle('completed', (idx + 1) < step);
        });

        const labels = [
            'Step 1 of 5: Personal Information',
            'Step 2 of 5: Cycle Pattern Changes',
            'Step 3 of 5: Common Symptoms & Patterns',
            'Step 4 of 5: Health Context',
            'Step 5 of 5: Generated Health Context'
        ];
        const stepLabelEl = document.getElementById('meno-review-step-label');
        if (stepLabelEl) stepLabelEl.textContent = labels[step - 1];

        // Footer buttons display
        const backBtn = document.getElementById('meno-wiz-back-btn');
        const nextBtn = document.getElementById('meno-wiz-next-btn');
        const saveBtn = document.getElementById('meno-wiz-save-btn');

        if (backBtn) backBtn.style.display = step > 1 ? 'block' : 'none';
        if (nextBtn) nextBtn.style.display = step < 5 ? 'block' : 'none';
        if (saveBtn) saveBtn.style.display = step === 5 ? 'block' : 'none';
    },

    selectWizardOption: function(group, val, btnEl) {
        this.wizardOptions[group] = val;
        const parent = btnEl.parentElement;
        if (parent) {
            parent.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        }
        btnEl.classList.add('active');
    },

    toggleSymptomChip: function(chipEl) {
        const sym = chipEl.getAttribute('data-sym');
        chipEl.classList.toggle('selected');
        if (chipEl.classList.contains('selected')) {
            if (!this.selectedSymptoms.includes(sym)) this.selectedSymptoms.push(sym);
        } else {
            this.selectedSymptoms = this.selectedSymptoms.filter(s => s !== sym);
        }
    },

    nextWizardStep: function() {
        if (this.wizardStep === 4) {
            // Build summary before showing Step 5
            this.buildWizardSummary();
        }
        if (this.wizardStep < 5) {
            this.showWizardStep(this.wizardStep + 1);
        }
    },

    prevWizardStep: function() {
        if (this.wizardStep > 1) {
            this.showWizardStep(this.wizardStep - 1);
        }
    },

    buildWizardSummary: function() {
        const titleEl = document.getElementById('meno-summary-title');
        const bodyEl = document.getElementById('meno-summary-body');
        const chipsEl = document.getElementById('meno-summary-chips');

        const no12mo = this.wizardOptions.no12mo === 'yes';
        const irregular = this.wizardOptions.irregular === 'yes';

        let title = 'Your Midlife Health Context';
        let body = 'Based on your recorded information: FemCare is actively tracking your cycle length patterns, vasomotor symptoms, and recovery trends. Continue monthly tracking to understand your personal health patterns.';

        if (no12mo) {
            title = 'Menopause Milestone Context';
            body = 'Based on your confirmed 12+ consecutive months of amenorrhea, you have reached the menopause timing milestone. FemCare is tracking long-term bone density, cardiovascular health, and postmenopausal wellbeing.';
        } else if (irregular) {
            title = 'Perimenopause Awareness Pattern';
            body = 'Observed cycle irregularity and symptom recordings indicate an active perimenopausal transition phase. FemCare is tracking cycle length changes, sleep recovery, and autonomic balance.';
        }

        if (titleEl) titleEl.textContent = title;
        if (bodyEl) bodyEl.textContent = body;

        if (chipsEl) {
            const activeItems = [...this.selectedSymptoms];
            if (this.wizardOptions.irregular === 'yes') activeItems.unshift('Cycle Irregularity');
            if (no12mo) activeItems.unshift('12+ Months Amenorrhea');
            
            if (activeItems.length === 0) activeItems.push('General Midlife Wellness');

            chipsEl.innerHTML = activeItems.map(item => `
                <span class="tag-btn" style="font-size: 11px; background: rgba(201,108,137,0.12); color: var(--pink-deep); border-color: rgba(201,108,137,0.3);">
                    ✓ ${item}
                </span>
            `).join('');
        }
    },

    saveWizardReview: async function() {
        if (!window.ApiClient) return;
        const lmp = document.getElementById('meno-rev-lmp')?.value || '';
        const no12mo = this.wizardOptions.no12mo === 'yes';
        const contra = document.getElementById('meno-rev-contra')?.value === 'yes';
        const hyst = document.getElementById('meno-rev-hyst')?.value === 'yes';
        const hrt = document.getElementById('meno-rev-hrt')?.value || '';
        const notes = document.getElementById('meno-rev-notes')?.value || '';

        try {
            await window.ApiClient.post('/menopause/review/complete', {
                confirmed_lmp: lmp,
                no_period_12mo: no12mo,
                hormonal_contraception: contra,
                hysterectomy: hyst,
                current_hrt: hrt,
                notes: notes
            });

            this.closeReviewModal();
            if (window.UI) window.UI.showToast('Midlife transition context saved!', 'success');
            await this.loadData();
        } catch (e) {
            console.error('[MenopauseManager] Save wizard error:', e);
        }
    },

    // CHECK-IN MODAL METHODS
    openCheckInModal: function() {
        if (window.UI) window.UI.openModal('modal-meno-checkin');
    },

    closeCheckInModal: function() {
        if (window.UI) window.UI.closeModal('modal-meno-checkin');
    },

    updateSliderLabel: function(labelId, val) {
        const labels = ['None', 'Mild', 'Moderate', 'High'];
        const labelEl = document.getElementById(labelId);
        if (labelEl) labelEl.textContent = labels[val] || 'None';
    },

    submitCheckInForm: async function(e) {
        if (e) e.preventDefault();
        if (!window.ApiClient) return;

        const cycleStatus = document.getElementById('meno-chk-cycle')?.value || 'period_occurred';
        const notes = document.getElementById('meno-chk-notes')?.value || '';
        const spotting = document.getElementById('meno-chk-spotting')?.checked || false;

        try {
            await window.ApiClient.post('/menopause/checkin', {
                status_change: cycleStatus,
                symptom_notes: notes,
                postmenopausal_spotting: spotting
            });

            this.closeCheckInModal();
            if (window.UI) window.UI.showToast('Monthly check-in recorded!', 'success');
            await this.loadData();
        } catch (e) {
            console.error('[MenopauseManager] Checkin form error:', e);
        }
    },

    // ADD SYMPTOM MODAL METHODS
    openAddSymptomModal: function() {
        this.addSymptomSeverity = 1;
        if (window.UI) window.UI.openModal('modal-meno-add-symptom');
    },

    closeAddSymptomModal: function() {
        if (window.UI) window.UI.closeModal('modal-meno-add-symptom');
    },

    selectSeverityLevel: function(sev, btnEl) {
        this.addSymptomSeverity = sev;
        const parent = btnEl.parentElement;
        if (parent) {
            parent.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        }
        btnEl.classList.add('active');
    },

    submitAddSymptomForm: async function(e) {
        if (e) e.preventDefault();
        if (!window.ApiClient) return;

        const name = document.getElementById('meno-sym-name')?.value || 'Symptom';
        const category = document.getElementById('meno-sym-category')?.value || 'Physical';
        const notes = document.getElementById('meno-sym-notes')?.value || '';

        try {
            await window.ApiClient.post('/menopause/vasomotor', {
                event_type: name.toLowerCase().includes('sweat') ? 'night_sweat' : 'hot_flush',
                severity: this.addSymptomSeverity >= 4 ? 'severe' : (this.addSymptomSeverity >= 2 ? 'moderate' : 'mild'),
                notes: `[${category}] ${notes}`
            });

            this.closeAddSymptomModal();
            if (window.UI) window.UI.showToast('Symptom entry saved!', 'success');
            await this.loadData();
        } catch (e) {
            console.error('[MenopauseManager] Add symptom error:', e);
        }
    }
};

// Initialize immediately upon script execution
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.MenopauseManager.init());
} else {
    window.MenopauseManager.init();
}
