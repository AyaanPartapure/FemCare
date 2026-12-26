// FemCare AI Health Insights Engine
// Powered by ML models trained on real women's health datasets
// All outputs are wellness pattern indicators — NOT clinical diagnoses

window.AIInsightsManager = {
    currentTab: 'overview',
    assessmentData: null,
    patternsData: null,
    correlationData: null,
    refreshTimer: null,

    init: function () {
        this.render();
    },

    render: async function () {
        const section = document.getElementById('ai-insights');
        if (!section) return;
        this.loadAssessment();
        this.bindTabs();
    },

    bindTabs: function () {
        const tabs = document.querySelectorAll('#ai-insights .ai-tab-btn');
        tabs.forEach(tab => {
            tab.onclick = () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.currentTab = tab.dataset.tab;
                this.renderTabContent();
            };
        });
    },

    loadAssessment: async function () {
        if (!window.ApiClient) return;
        try {
            this.showSkeletons('ai-insights-grid', 3);
            const [assessment, patterns, correlation] = await Promise.all([
                window.ApiClient.get('/ai-insights/assessment'),
                window.ApiClient.get('/ai-insights/symptom-patterns', { days: 30 }),
                window.ApiClient.get('/ai-insights/cycle-correlation')
            ]);
            this.assessmentData = assessment;
            this.patternsData = patterns;
            this.correlationData = correlation;
            this.renderTabContent();
            this.updateStatusBar();
        } catch (e) {
            console.warn('[AI Insights]', e);
            this.renderError();
        }
    },

    showSkeletons: function (containerId, count) {
        const el = document.getElementById(containerId);
        if (!el) return;
        el.innerHTML = Array.from({ length: count }, () => `
            <div class="skeleton-card" style="height:180px; border-radius:20px; background: linear-gradient(90deg, var(--bg-card) 25%, var(--border-color) 50%, var(--bg-card) 75%); background-size: 200% 100%; animation: shimmerPulse 1.5s infinite;"></div>
        `).join('');
    },

    renderTabContent: function () {
        switch (this.currentTab) {
            case 'overview': this.renderOverview(); break;
            case 'patterns': this.renderPatterns(); break;
            case 'cycle': this.renderCycleCorrelation(); break;
            case 'models': this.renderModelInfo(); break;
        }
    },

    updateStatusBar: function () {
        const d = this.assessmentData;
        if (!d) return;
        const mlBadge = document.getElementById('ai-ml-status-badge');
        const symCount = document.getElementById('ai-symptoms-analyzed');
        const assTime = document.getElementById('ai-assessment-time');

        if (mlBadge) {
            mlBadge.textContent = d.ml_available ? 'ML Models Active' : 'Pattern Analysis';
            mlBadge.className = 'ai-status-badge ' + (d.ml_available ? 'active' : 'limited');
        }
        if (symCount) symCount.textContent = `${d.symptoms_analyzed || 0} symptom${d.symptoms_analyzed !== 1 ? 's' : ''} analysed`;
        if (assTime) {
            const t = new Date(d.assessment_time);
            assTime.textContent = `Updated ${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        }
    },

    renderOverview: function () {
        const grid = document.getElementById('ai-insights-grid');
        if (!grid) return;

        const insights = this.assessmentData?.insights || [];
        const d = this.assessmentData;

        if (!insights.length) {
            grid.innerHTML = this.emptyState(
                'No Patterns Yet',
                'Log symptoms over time so FemCare can surface meaningful patterns from your personal health history and wearable context.',
                'Log Symptoms',
                "window.UI && window.UI.navigateTo('symptoms')"
            );
            return;
        }

        // Safety disclaimer banner
        let html = `
            <div style="grid-column: 1 / -1; background: linear-gradient(135deg, rgba(190,232,247,0.15), rgba(244,175,195,0.1)); border: 1px solid var(--blue-soft); border-radius: 16px; padding: 14px 18px; display: flex; gap: 12px; align-items: flex-start;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--blue-deep)" stroke-width="2" style="flex-shrink:0; margin-top:1px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                <div>
                    <strong style="font-size:13px; color:var(--blue-deep);">Wellness Pattern Insights</strong>
                    <p style="font-size:12px; color:var(--text-secondary); margin:2px 0 0 0; line-height:1.5;">
                        These insights are pattern indicators based on ML models trained on real women's health datasets. 
                        They are <strong>not clinical diagnoses</strong>. Always consult a qualified healthcare provider for medical decisions.
                    </p>
                </div>
            </div>
        `;

        // Insight cards
        insights.forEach((insight, idx) => {
            const colors = {
                pink: { bg: 'rgba(244,175,195,0.12)', border: 'rgba(244,175,195,0.35)', text: 'var(--pink-deep)', icon: '#C96C89' },
                blue: { bg: 'rgba(190,232,247,0.15)', border: 'rgba(190,232,247,0.4)', text: 'var(--blue-deep)', icon: '#2E86C1' },
                purple: { bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.3)', text: '#7C3AED', icon: '#7C3AED' },
                amber: { bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.3)', text: '#D97706', icon: '#D97706' },
                teal: { bg: 'rgba(20,184,166,0.1)', border: 'rgba(20,184,166,0.3)', text: '#0F766E', icon: '#0F766E' }
            };
            const c = colors[insight.color] || colors.pink;
            const iconSvg = this.getInsightIcon(insight.icon, c.icon);

            html += `
                <div class="ai-insight-card" style="
                    background: ${c.bg}; border: 1px solid ${c.border}; border-radius: 20px; padding: 22px;
                    animation: fadeUp 0.4s cubic-bezier(0.22,1,0.36,1) backwards;
                    animation-delay: ${idx * 80}ms;
                    transition: transform 0.25s ease, box-shadow 0.25s ease;
                    cursor: default;
                " onmouseenter="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 12px 32px rgba(34,48,66,0.08)';"
                   onmouseleave="this.style.transform=''; this.style.boxShadow='';">
                    <div style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:14px;">
                        <div style="width:42px; height:42px; border-radius:12px; background:${c.bg}; border: 1px solid ${c.border}; display:flex; align-items:center; justify-content:center;">
                            ${iconSvg}
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:26px; font-weight:800; color:${c.text}; line-height:1;">${insight.value}</div>
                            <div style="font-size:10.5px; font-weight:700; color:${c.text}; opacity:0.8; text-transform:uppercase; letter-spacing:0.5px;">${insight.value_label}</div>
                        </div>
                    </div>
                    <h4 style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:6px;">${insight.title}</h4>
                    <p style="font-size:12.5px; color:var(--text-secondary); line-height:1.55; margin-bottom:12px;">${insight.description}</p>
                    <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                        <span style="font-size:10px; font-weight:700; padding:3px 9px; border-radius:6px; background:var(--bg-main); border:1px solid var(--border-color); color:var(--text-secondary);">
                            ${insight.category}
                        </span>
                        <span style="font-size:10px; font-weight:700; padding:3px 9px; border-radius:6px; background:${c.bg}; border:1px solid ${c.border}; color:${c.text};">
                            ${insight.source}
                        </span>
                    </div>
                    ${insight.safety_note ? `
                    <div style="margin-top:12px; padding:8px 12px; background:rgba(255,255,255,0.6); border-radius:10px; font-size:11px; color:var(--text-secondary); line-height:1.4; display:flex; gap:6px; align-items:flex-start;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0; margin-top:1px;"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                        ${insight.safety_note}
                    </div>` : ''}
                </div>
            `;
        });

        // Dataset attribution card
        const datasets = d?.datasets_used || [];
        if (datasets.length) {
            html += `
                <div style="grid-column: 1 / -1; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; padding: 18px 22px;">
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                        <span style="font-size:13px; font-weight:700; color:var(--text-main);">Real Datasets Powering These Insights</span>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        ${datasets.map(ds => `<span style="font-size:11.5px; font-weight:600; padding:5px 12px; border-radius:9999px; background: var(--pink-soft); color: var(--pink-deep); border: 1px solid rgba(244,175,195,0.4);">${ds}</span>`).join('')}
                    </div>
                </div>
            `;
        }

        grid.innerHTML = html;
    },

    renderPatterns: function () {
        const grid = document.getElementById('ai-insights-grid');
        if (!grid) return;
        const d = this.patternsData;

        if (!d || !d.patterns?.length) {
            grid.innerHTML = this.emptyState('No Patterns Yet', 'Log at least 5 symptoms to see frequency patterns emerge.', 'Log Symptoms', "window.UI && window.UI.navigateTo('symptoms')");
            return;
        }

        let html = `
            <!-- Stats Row -->
            <div style="grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px;">
                ${[
                    { label: 'Total Logs', value: d.total_logs, icon: '📋', color: 'pink' },
                    { label: 'Days with Symptoms', value: d.days_with_symptoms, icon: '📅', color: 'blue' },
                    { label: 'Unique Symptoms', value: d.patterns.length, icon: '🔍', color: 'purple' }
                ].map(s => `
                    <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:16px; padding:18px; text-align:center;">
                        <div style="font-size:22px; margin-bottom:4px;">${s.icon}</div>
                        <div style="font-size:26px; font-weight:800; color:var(--text-main);">${s.value}</div>
                        <div style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">${s.label}</div>
                    </div>
                `).join('')}
            </div>

            <!-- Frequency Chart -->
            <div style="grid-column: 1 / -1; background:var(--bg-card); border:1px solid var(--border-color); border-radius:20px; padding:22px;">
                <h4 style="font-size:15px; font-weight:700; color:var(--text-main); margin-bottom:18px;">Symptom Frequency (Last 30 Days)</h4>
                <div style="display:flex; flex-direction:column; gap:12px;">
                    ${d.patterns.slice(0, 8).map((p, i) => {
                        const max = d.patterns[0].count;
                        const pct = Math.round((p.count / max) * 100);
                        const sevColor = p.most_common_severity === 'Severe' ? '#EF4444' : (p.most_common_severity === 'Moderate' ? '#F59E0B' : '#10B981');
                        return `
                        <div style="animation: fadeUp 0.3s backwards; animation-delay:${i*60}ms;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                                <div style="display:flex; align-items:center; gap:8px;">
                                    <span style="font-size:13.5px; font-weight:600; color:var(--text-main);">${p.symptom}</span>
                                    <span style="font-size:10px; font-weight:700; padding:2px 7px; border-radius:5px; background:${sevColor}20; color:${sevColor};">${p.most_common_severity}</span>
                                </div>
                                <span style="font-size:12px; font-weight:700; color:var(--text-secondary);">${p.count}×</span>
                            </div>
                            <div style="width:100%; height:8px; background:var(--bg-main); border-radius:4px; overflow:hidden;">
                                <div style="width:${pct}%; height:100%; background: linear-gradient(90deg, var(--pink-primary), var(--blue-accent)); border-radius:4px; transition: width 0.8s cubic-bezier(0.22,1,0.36,1);"></div>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>

            <!-- Pattern Insights -->
            <div style="grid-column: 1 / -1; background: linear-gradient(135deg, rgba(244,175,195,0.08), rgba(190,232,247,0.08)); border: 1px solid var(--border-color); border-radius:20px; padding:22px;">
                <h4 style="font-size:15px; font-weight:700; color:var(--text-main); margin-bottom:14px;">Pattern Insights</h4>
                <div style="display:flex; flex-direction:column; gap:10px;">
                    ${(d.insights || []).map(insight => `
                        <div style="display:flex; gap:10px; align-items:flex-start; padding:12px; background:var(--bg-card); border-radius:12px; border:1px solid var(--border-color);">
                            <div style="width:22px; height:22px; border-radius:6px; background: rgba(244,175,195,0.2); flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:12px;">💡</div>
                            <p style="font-size:13px; color:var(--text-secondary); line-height:1.55; margin:0;">${insight}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        grid.innerHTML = html;
    },

    renderCycleCorrelation: function () {
        const grid = document.getElementById('ai-insights-grid');
        if (!grid) return;
        const d = this.correlationData;

        if (!d?.available) {
            grid.innerHTML = this.emptyState(
                'More Data Needed',
                d?.message || 'Log symptoms across multiple cycles to see phase correlations emerge.',
                'View Cycle Tracker',
                "window.UI && window.UI.navigateTo('cycle')"
            );
            return;
        }

        const phaseColors = {
            'Menstrual (Days 1-5)': '#EF4444',
            'Follicular (Days 6-13)': '#10B981',
            'Ovulation (Days 14-16)': '#F59E0B',
            'Luteal (Days 17-28)': '#8B5CF6'
        };

        let html = `
            <div style="grid-column: 1 / -1;">
                <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:16px; padding:14px 18px; margin-bottom:16px; display:flex; gap:10px; align-items:center;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--blue-deep)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                    <p style="font-size:12.5px; color:var(--text-secondary); margin:0; line-height:1.5;">Cycle phase correlations are based on ${d.cycles_analyzed} recorded cycle${d.cycles_analyzed !== 1 ? 's' : ''} and your personal symptom logs. Patterns vary by individual.</p>
                </div>
            </div>
            ${(d.correlations || []).map((phase, idx) => {
                const color = phaseColors[phase.phase] || '#C96C89';
                return `
                <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:20px; padding:20px; animation: fadeUp 0.35s backwards; animation-delay:${idx*80}ms;">
                    <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px;">
                        <div style="width:12px; height:12px; border-radius:50%; background:${color}; box-shadow: 0 0 8px ${color}60; flex-shrink:0;"></div>
                        <h4 style="font-size:13.5px; font-weight:700; color:var(--text-main);">${phase.phase}</h4>
                        <span style="margin-left:auto; font-size:11px; font-weight:700; padding:3px 9px; border-radius:6px; background:var(--bg-main); border:1px solid var(--border-color); color:var(--text-secondary);">${phase.total_logs} logs</span>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:6px;">
                        ${phase.top_symptoms.map((s, si) => `
                            <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 10px; background:var(--bg-main); border-radius:9px;">
                                <span style="font-size:12.5px; color:var(--text-main); font-weight:${si===0?'700':'500'};">${s.name}</span>
                                <span style="font-size:11px; font-weight:700; color:${color};">${s.count}×</span>
                            </div>
                        `).join('')}
                    </div>
                </div>`;
            }).join('')}
        `;

        grid.innerHTML = html;
    },

    renderModelInfo: function () {
        const grid = document.getElementById('ai-insights-grid');
        if (!grid) return;
        const d = this.assessmentData;

        const models = [
            { name: 'Menstrual Pain Predictor', type: 'Regression (Random Forest)', metric: 'R² = 0.776, MAE = 0.86', dataset: 'Menstrual Health & Productivity Dataset', rows: '17,976', icon: '🩸', use: 'Estimates pain intensity patterns from lifestyle context' },
            { name: 'Cycle Regularity Classifier', type: 'Classification (Random Forest)', metric: 'Accuracy = 94.9%', dataset: 'Menstrual Health & Productivity Dataset', rows: '17,976', icon: '📅', use: 'Classifies cycle as regular or irregular from lifestyle factors' },
            { name: 'PCOS Pattern Risk Scorer', type: 'Classification (Gradient Boosting)', metric: 'Accuracy = 64.2%, ROC-AUC = 0.604', dataset: 'Polycystic Ovary Syndrome (PCOS) Dataset', rows: '541', icon: '🔬', use: 'Hormonal pattern signal based on clinical indicators' },
            { name: 'Thyroid Pattern Detector', type: 'Classification (Random Forest)', metric: 'Accuracy = 93.5%, F1 = 0.87', dataset: 'Thyroid Disease Dataset', rows: '9,172', icon: '🦋', use: 'Detects thyroid-related symptom patterns from health context' },
            { name: 'Maternal Risk Classifier', type: 'Classification (Gradient Boosting)', metric: 'Accuracy = 97.1%', dataset: 'Maternal Health & High Risk Pregnancy Dataset', rows: '1,205', icon: '🤱', use: 'Pregnancy support risk context for safety guidance' }
        ];

        let html = `
            <div style="grid-column: 1 / -1; background: linear-gradient(135deg, rgba(244,175,195,0.12), rgba(190,232,247,0.1)); border:1px solid var(--border-color); border-radius:20px; padding:22px;">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                    <h3 style="font-size:16px; font-weight:800; color:var(--text-main);">ML Models — Technical Overview</h3>
                </div>
                <p style="font-size:13px; color:var(--text-secondary); line-height:1.6; margin:0;">
                    FemCare uses ${d?.ml_available ? '<strong style="color:var(--pink-deep)">5 trained ML models</strong>' : 'pattern analysis'} from real Kaggle datasets covering menstrual health, PCOS, thyroid disease, and maternal health. All models are <strong>wellness pattern indicators only</strong> — not clinical diagnostic tools.
                </p>
            </div>
            ${models.map((m, idx) => `
                <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:20px; padding:20px; animation: fadeUp 0.35s backwards; animation-delay:${idx*70}ms;">
                    <div style="display:flex; align-items:center; gap:12px; margin-bottom:14px;">
                        <div style="font-size:24px;">${m.icon}</div>
                        <div>
                            <h4 style="font-size:14px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${m.name}</h4>
                            <span style="font-size:11px; color:var(--text-secondary);">${m.type}</span>
                        </div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr; gap:8px;">
                        <div style="padding:10px 12px; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.2); border-radius:10px;">
                            <span style="font-size:10.5px; font-weight:700; color:#059669; text-transform:uppercase; letter-spacing:0.5px;">Performance</span>
                            <p style="font-size:12.5px; color:var(--text-main); font-weight:600; margin:3px 0 0 0;">${m.metric}</p>
                        </div>
                        <div style="padding:10px 12px; background:var(--bg-main); border:1px solid var(--border-color); border-radius:10px;">
                            <span style="font-size:10.5px; font-weight:700; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.5px;">Dataset</span>
                            <p style="font-size:12px; color:var(--text-main); margin:3px 0 0 0;">${m.dataset} <span style="color:var(--text-secondary);">(${m.rows} rows)</span></p>
                        </div>
                        <div style="padding:10px 12px; background:rgba(244,175,195,0.08); border:1px solid rgba(244,175,195,0.2); border-radius:10px;">
                            <span style="font-size:10.5px; font-weight:700; color:var(--pink-deep); text-transform:uppercase; letter-spacing:0.5px;">Used For</span>
                            <p style="font-size:12px; color:var(--text-main); margin:3px 0 0 0;">${m.use}</p>
                        </div>
                    </div>
                </div>
            `).join('')}
        `;

        grid.innerHTML = html;
    },

    getInsightIcon: function (type, color) {
        const icons = {
            pain: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
            cycle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 3"/></svg>`,
            hormone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"/></svg>`,
            thyroid: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
            chart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
            maternal: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`,
        };
        return icons[type] || icons.chart;
    },

    emptyState: function (title, msg, ctaLabel, ctaAction) {
        return `
            <div style="grid-column:1/-1; text-align:center; padding:64px 24px; background:var(--bg-card); border-radius:20px; border:1px solid var(--border-color);">
                <div style="width:60px; height:60px; border-radius:18px; background: linear-gradient(135deg, var(--pink-soft), var(--blue-soft)); margin: 0 auto 16px; display:flex; align-items:center; justify-content:center; font-size:26px;">🧠</div>
                <h4 style="font-size:17px; font-weight:700; color:var(--text-main); margin-bottom:8px;">${title}</h4>
                <p style="font-size:13.5px; color:var(--text-secondary); max-width:360px; margin: 0 auto 20px; line-height:1.6;">${msg}</p>
                <button class="btn btn-primary" onclick="${ctaAction}" style="min-width:160px;">${ctaLabel}</button>
            </div>
        `;
    },

    renderError: function () {
        const grid = document.getElementById('ai-insights-grid');
        if (!grid) return;
        grid.innerHTML = this.emptyState(
            'Insights Unavailable',
            'Could not load AI health insights. Make sure you are logged in and have symptom data recorded.',
            'Refresh',
            'window.AIInsightsManager.loadAssessment()'
        );
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Refresh insights when symptoms are saved
    document.addEventListener('femcare:dataUpdated', (e) => {
        if (e.detail?.type === 'symptoms' && window.AIInsightsManager) {
            window.AIInsightsManager.loadAssessment();
        }
    });
});
