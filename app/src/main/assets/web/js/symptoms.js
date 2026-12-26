// FemCare Comprehensive Women's Health Symptom Logging & Clinical History Engine

window.SymptomsManager = {
    currentFilter: 'all',
    timeFilter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    editingSymptomId: null,
    selectedSymptomsForLog: new Map(), // symptomName -> severity ('Mild'|'Moderate'|'Severe')

    // Comprehensive Structured Women's Health Symptom Library
    symptomCategories: [
        {
            id: 'menstrual',
            label: 'Menstrual & Pelvic',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"></circle><line x1="12" y1="2" x2="12" y2="4"></line></svg>`,
            symptoms: ['Cramps', 'Pelvic pain', 'Lower abdominal discomfort', 'Heavy bleeding', 'Light bleeding', 'Spotting', 'Irregular bleeding', 'Clots', 'Back pain', 'Breast tenderness', 'Bloating']
        },
        {
            id: 'energy',
            label: 'General & Energy',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>`,
            symptoms: ['Fatigue', 'Low energy', 'Weakness', 'Dizziness', 'Light-headedness', 'Body aches', 'Chills', 'Feeling unusually warm']
        },
        {
            id: 'neurological',
            label: 'Head & Neurological',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><path d="M12 8v4"></path><path d="M12 16h.01"></path></svg>`,
            symptoms: ['Headache', 'Migraine', 'Dizziness', 'Difficulty concentrating', 'Brain fog', 'Sensitivity to light']
        },
        {
            id: 'digestive',
            label: 'Digestive & Gut',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2v20"></path><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>`,
            symptoms: ['Nausea', 'Vomiting', 'Constipation', 'Diarrhea', 'Gas', 'Bloating', 'Abdominal discomfort', 'Changes in appetite']
        },
        {
            id: 'mood',
            label: 'Mood & Emotional',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>`,
            symptoms: ['Mood changes', 'Irritability', 'Anxiety / nervousness', 'Low mood', 'Emotional sensitivity', 'Difficulty concentrating', 'Restlessness']
        },
        {
            id: 'sleep',
            label: 'Sleep Quality',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`,
            symptoms: ['Difficulty falling asleep', 'Frequent waking', 'Poor sleep quality', 'Excessive sleepiness', 'Early waking', 'Night sweats', 'Restless sleep']
        },
        {
            id: 'skin',
            label: 'Skin & Hair',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"></circle><path d="M12 3v18"></path></svg>`,
            symptoms: ['Acne', 'Oily skin', 'Dry skin', 'Hair loss / thinning', 'Increased hair growth', 'Skin sensitivity']
        },
        {
            id: 'menopause',
            label: 'Perimenopause / Menopause',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2v4"></path><path d="M12 18v4"></path><path d="M4.93 4.93l2.83 2.83"></path><path d="M16.24 16.24l2.83 2.83"></path></svg>`,
            symptoms: ['Hot flashes', 'Night sweats', 'Sleep disturbance', 'Mood changes', 'Vaginal dryness', 'Reduced energy', 'Difficulty concentrating']
        },
        {
            id: 'pregnancy',
            label: 'Pregnancy Support',
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
            symptoms: ['Nausea', 'Fatigue', 'Breast tenderness', 'Back discomfort', 'Sleep difficulty', 'Frequent urination', 'Appetite change']
        }
    ],

    init: function() {
        this.render();
        this.injectModalHtml();
    },

    fetchSymptoms: async function() {
        if (!window.ApiClient) return { count: 0, top_symptom: 'None', symptoms: [] };
        try {
            const params = {};
            if (this.searchQuery) params.search = this.searchQuery;
            if (this.currentFilter !== 'all') params.severity = this.currentFilter;
            if (this.timeFilter === 'today') params.days = 1;
            else if (this.timeFilter === '7d') params.days = 7;
            else if (this.timeFilter === '30d') params.days = 30;

            const res = await window.ApiClient.get('/symptoms', params);
            let items = res.symptoms || [];

            if (this.categoryFilter !== 'all') {
                const catObj = this.symptomCategories.find(c => c.id === this.categoryFilter);
                if (catObj) {
                    const catKeywords = catObj.symptoms.map(s => s.toLowerCase());
                    items = items.filter(r => {
                        const rSym = r.symptom.toLowerCase();
                        return catKeywords.some(kw => rSym.includes(kw));
                    });
                }
            }

            return {
                count: res.count || items.length,
                top_symptom: res.top_symptom || 'None',
                frequency: res.frequency || {},
                symptoms: items
            };
        } catch (e) {
            console.warn('[Symptoms] Error fetching:', e);
            return { count: 0, top_symptom: 'None', symptoms: [] };
        }
    },

    render: async function() {
        const container = document.getElementById('symptoms');
        if (!container) return;

        const data = await this.fetchSymptoms();
        const symptomsList = data.symptoms;

        // Group Timeline: Today, Yesterday, This Week, Earlier
        const groups = this.groupSymptomsByTimeline(symptomsList);

        let categoryPillsHtml = `
            <button class="tag-btn ${this.categoryFilter === 'all' ? 'active' : ''}" onclick="window.SymptomsManager.setCategoryFilter('all')">All Categories</button>
        `;
        this.symptomCategories.forEach(cat => {
            categoryPillsHtml += `
                <button class="tag-btn ${this.categoryFilter === cat.id ? 'active' : ''}" onclick="window.SymptomsManager.setCategoryFilter('${cat.id}')">
                    ${cat.label}
                </button>
            `;
        });

        container.innerHTML = `
            <div class="page-header flex-between mb-4" style="flex-wrap: wrap; gap: 16px;">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><path d="M9 14l2 2 4-4"></path></svg>
                        </span>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">Symptom Logging & Longitudinal History</h2>
                    </div>
                    <p class="text-sm text-secondary" style="max-width: 720px;">
                        Record user-confirmed health symptoms. FemCare automatically captures contemporaneous cycle day and biometric context to calibrate personalized wellness guidance.
                    </p>
                </div>
                <button class="btn btn-primary" onclick="window.SymptomsManager.openLogModal()">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-right: 6px;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    Log Symptom
                </button>
            </div>

            <!-- Quick Analytics Summary Header -->
            <div class="trend-summary-stats-grid mb-4">
                <div class="trend-stat-box">
                    <span class="stat-label">Logged This Month</span>
                    <div class="stat-value-row">
                        <span class="stat-number">${data.count}</span>
                        <span class="stat-unit">entries</span>
                    </div>
                    <span class="text-xs text-muted mt-1">User Confirmed</span>
                </div>
                <div class="trend-stat-box">
                    <span class="stat-label">Most Frequent</span>
                    <div class="stat-value-row">
                        <span class="stat-number" style="font-size: 17px; color: var(--pink-deep);">${data.top_symptom}</span>
                    </div>
                    <span class="text-xs text-muted mt-1">Across Current Window</span>
                </div>
                <div class="trend-stat-box">
                    <span class="stat-label">Days With Symptoms</span>
                    <div class="stat-value-row">
                        <span class="stat-number">${new Set(symptomsList.map(s => s.timestamp ? s.timestamp.split('T')[0] : '')).size}</span>
                        <span class="stat-unit">active days</span>
                    </div>
                    <span class="text-xs text-muted mt-1">Recent 30 Days</span>
                </div>
                <div class="trend-stat-box">
                    <span class="stat-label">Data Policy</span>
                    <div class="stat-value-row">
                        <span class="stat-number" style="font-size: 15px; color: var(--status-green);">Patient Reported</span>
                    </div>
                    <span class="text-xs text-muted mt-1">Wearable Context Linked</span>
                </div>
            </div>

            <!-- Search and Filter Bar Panel -->
            <div class="card-panel mb-4" style="padding: 20px 24px; border-radius: 20px;">
                <div style="display: flex; flex-direction: column; gap: 14px;">
                    <div style="position: relative; width: 100%;">
                        <input type="text" id="symptom-search-input" class="form-control" 
                               placeholder="Search symptoms or clinical notes (e.g. cramps, fatigue, headache)..." 
                               value="${this.searchQuery}" 
                               oninput="window.SymptomsManager.handleSearch(this.value)"
                               style="height: 46px; padding-left: 42px; border-radius: 12px; font-size: 14px;">
                        <span style="position: absolute; left: 14px; top: 13px; color: var(--text-muted); pointer-events: none;">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                        </span>
                    </div>

                    <!-- Category and Severity Filter Pills -->
                    <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                        <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-right: 4px;">Severity:</span>
                        <button class="tag-btn ${this.currentFilter === 'all' ? 'active' : ''}" onclick="window.SymptomsManager.setFilter('all')">All</button>
                        <button class="tag-btn ${this.currentFilter === 'mild' ? 'active' : ''}" onclick="window.SymptomsManager.setFilter('mild')">Mild</button>
                        <button class="tag-btn ${this.currentFilter === 'moderate' ? 'active' : ''}" onclick="window.SymptomsManager.setFilter('moderate')">Moderate</button>
                        <button class="tag-btn ${this.currentFilter === 'severe' ? 'active' : ''}" onclick="window.SymptomsManager.setFilter('severe')">Severe</button>

                        <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin: 0 4px 0 12px;">Window:</span>
                        <button class="tag-btn ${this.timeFilter === 'all' ? 'active' : ''}" onclick="window.SymptomsManager.setTimeFilter('all')">All Time</button>
                        <button class="tag-btn ${this.timeFilter === 'today' ? 'active' : ''}" onclick="window.SymptomsManager.setTimeFilter('today')">Today</button>
                        <button class="tag-btn ${this.timeFilter === '7d' ? 'active' : ''}" onclick="window.SymptomsManager.setTimeFilter('7d')">7 Days</button>
                        <button class="tag-btn ${this.timeFilter === '30d' ? 'active' : ''}" onclick="window.SymptomsManager.setTimeFilter('30d')">30 Days</button>
                    </div>

                    <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center; border-top: 1px solid var(--border-color); padding-top: 10px;">
                        <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-right: 4px;">Categories:</span>
                        ${categoryPillsHtml}
                    </div>
                </div>
            </div>

            <!-- Pattern Awareness Banner (PCOS / Thyroid Bridge) -->
            <div class="card-panel mb-4" style="background: linear-gradient(135deg, #FFF9FB 0%, #F5FAFD 100%); border: 1px solid var(--border-color); border-radius: 16px; padding: 16px 20px;">
                <div class="flex-between" style="flex-wrap: wrap; gap: 10px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">🌸</span>
                        <div>
                            <strong style="font-size: 13.5px; color: var(--text-main);">Hormonal & Thyroid Pattern Correlation</strong>
                            <div style="font-size: 11.5px; color: var(--text-secondary);">Your logged symptoms can be correlated with cycle rhythm and wearable telemetry.</div>
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-secondary btn-sm" style="font-size: 11.5px;" onclick="window.navigateToRoute('pcos')">PCOS Review</button>
                        <button class="btn btn-secondary btn-sm" style="font-size: 11.5px;" onclick="window.navigateToRoute('thyroid')">Thyroid Review</button>
                    </div>
                </div>
            </div>

            <!-- Grouped Timeline List -->
            <div class="symptom-timeline-container mb-4">
                ${this.renderTimelineGroups(groups)}
            </div>

            <!-- Personalized Guidance Section (Merged Symptoms + Guidance) -->
            <div id="symptoms-guidance-container"></div>
        `;


        const guidanceEl = document.getElementById('symptoms-guidance-container');
        if (guidanceEl && window.RecommendationsManager) {
            window.RecommendationsManager.renderInContainer(guidanceEl);
        }
    },


    groupSymptomsByTimeline: function(symptoms) {
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

        const groups = {
            today: [],
            yesterday: [],
            thisWeek: [],
            earlier: []
        };

        symptoms.forEach(s => {
            const d = s.timestamp ? s.timestamp.split('T')[0] : '';
            if (d === today) groups.today.push(s);
            else if (d === yesterday) groups.yesterday.push(s);
            else if (d >= weekAgo) groups.thisWeek.push(s);
            else groups.earlier.push(s);
        });

        return groups;
    },

    renderTimelineGroups: function(groups) {
        let html = '';
        const order = [
            { key: 'today', label: 'Today' },
            { key: 'yesterday', label: 'Yesterday' },
            { key: 'thisWeek', label: 'This Week' },
            { key: 'earlier', label: 'Earlier Records' }
        ];

        let total = 0;
        order.forEach(g => {
            const list = groups[g.key];
            total += list.length;
            if (list.length > 0) {
                html += `
                    <div class="mb-4">
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
                            <span style="width: 8px; height: 8px; border-radius: 50%; background: var(--pink-deep);"></span>
                            <strong style="font-size: 14px; color: var(--text-main); text-transform: uppercase; letter-spacing: 0.5px;">${g.label}</strong>
                            <span class="tag-btn" style="font-size: 10px; padding: 1px 6px;">${list.length}</span>
                        </div>
                        <div class="period-history-list">
                            ${list.map(s => this.renderSymptomCard(s)).join('')}
                        </div>
                    </div>
                `;
            }
        });

        if (total === 0) {
            html = `
                <div class="card-panel empty-state" style="padding: 56px 24px; text-align: center; border: 1px dashed var(--border-color); border-radius: 20px;">
                    <div style="width: 56px; height: 56px; border-radius: 16px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; margin: 0 auto 14px auto;">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><path d="M9 14l2 2 4-4"></path></svg>
                    </div>
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin-bottom: 4px;">No symptoms match your criteria</h3>
                    <p class="text-sm text-secondary mb-4">Try clearing your search query or log a new symptom.</p>
                    <button class="btn btn-primary btn-sm" onclick="window.SymptomsManager.openLogModal()">+ Log New Symptom</button>
                </div>
            `;
        }

        return html;
    },

    renderSymptomCard: function(s) {
        const severityClass = (s.severity || 'Moderate').toLowerCase();
        let wearContext = null;
        if (s.wearable_context) {
            try {
                wearContext = typeof s.wearable_context === 'string' ? json.loads(s.wearable_context) : s.wearable_context;
            } catch (e) {
                try { wearContext = JSON.parse(s.wearable_context); } catch (_) {}
            }
        }

        const dateObj = new Date(s.timestamp || Date.now());
        const timeFmt = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const dateFmt = dateObj.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

        return `
            <div class="card-panel" style="padding: 20px 24px; border-radius: 18px; transition: all 0.2s var(--ease-premium);">
                <div class="flex-between flex-wrap mb-2" style="gap: 12px;">
                    <div>
                        <div class="flex-gap" style="align-items: center; margin-bottom: 4px;">
                            <strong style="font-size: 17px; font-weight: 800; color: var(--text-main);">${s.symptom}</strong>
                            <span class="tag-btn active" style="font-size: 11px; padding: 2px 8px; ${severityClass === 'severe' ? 'background: rgba(239, 68, 68, 0.12); color: #EF4444; border-color: rgba(239, 68, 68, 0.3);' : (severityClass === 'mild' ? 'background: var(--blue-soft); color: var(--blue-deep); border-color: var(--blue-primary);' : 'background: var(--pink-soft); color: var(--pink-deep); border-color: var(--pink-primary);')}">
                                ${s.severity || 'Moderate'}
                            </span>
                            ${s.pain_level ? `<span class="data-badge" style="background: var(--bg-main); color: var(--text-main); font-weight: 700; font-size: 11px;">Pain: ${s.pain_level}/10</span>` : ''}
                        </div>
                        <span class="text-xs text-muted">${dateFmt} at ${timeFmt} • Source: <strong>${s.source === 'wearable_prompt_user_confirmed' ? 'Band Prompt (Confirmed)' : 'User Logged'}</strong></span>
                    </div>

                    <div class="flex-gap">
                        <button class="btn btn-secondary btn-sm" onclick="window.SymptomsManager.openEditModal(${s.id})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="window.SymptomsManager.confirmDelete(${s.id})">Delete</button>
                    </div>
                </div>

                ${s.notes ? `<p class="text-sm text-secondary mb-3" style="font-style: italic; line-height: 1.5; background: var(--bg-main); padding: 8px 12px; border-radius: 8px;">“${s.notes}”</p>` : ''}

                <!-- Context Badges -->
                <div class="flex-between flex-wrap" style="font-size: 12px; color: var(--text-secondary); border-top: 1px solid var(--border-color); padding-top: 10px; gap: 8px;">
                    <div class="flex-gap" style="align-items: center; flex-wrap: wrap;">
                        ${s.cycle_day ? `<span class="data-badge" style="background: var(--pink-soft); color: var(--pink-deep);">🌸 Cycle Day ${s.cycle_day}</span>` : ''}
                        ${wearContext ? `
                            <span class="data-badge" style="background: var(--blue-soft); color: var(--blue-deep);">
                                ⌚ HR ${wearContext.heart_rate || wearContext.hr || '--'} bpm • GSR ${wearContext.gsr || '--'} µS • Temp ${wearContext.temperature || wearContext.temp || '--'}°C
                            </span>
                        ` : '<span class="text-xs text-muted">No wearable snapshot</span>'}
                    </div>
                </div>
            </div>
        `;
    },

    handleSearch: function(val) {
        this.searchQuery = val.trim();
        this.render();
    },

    setFilter: function(f) {
        this.currentFilter = f;
        this.render();
    },

    setTimeFilter: function(t) {
        this.timeFilter = t;
        this.render();
    },

    setCategoryFilter: function(c) {
        this.categoryFilter = c;
        this.render();
    },

    // Multi-Step Modal for Logging / Editing Symptoms
    openLogModal: function(editRecord = null) {
        this.editingSymptomId = editRecord ? editRecord.id : null;
        this.selectedSymptomsForLog.clear();

        const modal = document.getElementById('log-symptom-modal');
        if (!modal) {
            this.injectModalHtml();
        }

        const titleEl = document.getElementById('symptom-modal-title');
        const notesInput = document.getElementById('symptom-notes-input');
        const painSlider = document.getElementById('symptom-pain-slider');
        const painVal = document.getElementById('symptom-pain-display');
        const customInput = document.getElementById('symptom-custom-input');
        const errEl = document.getElementById('symptom-modal-error');

        if (errEl) errEl.classList.add('hidden');

        if (editRecord) {
            if (titleEl) titleEl.textContent = 'Edit Symptom Record';
            if (notesInput) notesInput.value = editRecord.notes || '';
            if (painSlider) painSlider.value = editRecord.pain_level || 3;
            if (painVal) painVal.textContent = `${editRecord.pain_level || 3}/10`;
            
            // Set existing symptoms with severity
            const names = editRecord.symptom.split(',').map(s => s.trim());
            names.forEach(n => {
                this.selectedSymptomsForLog.set(n, editRecord.severity || 'Moderate');
            });
        } else {
            if (titleEl) titleEl.textContent = 'Log Symptoms';
            if (notesInput) notesInput.value = '';
            if (painSlider) painSlider.value = 3;
            if (painVal) painVal.textContent = '3/10';
            if (customInput) customInput.value = '';
            // Default selection
            this.selectedSymptomsForLog.set('Cramps', 'Moderate');
        }

        this.renderModalSymptomChips();
        window.UI.openModal('log-symptom-modal');
    },

    openEditModal: async function(id) {
        const res = await window.ApiClient.get('/symptoms');
        const rec = (res.symptoms || []).find(r => r.id === id);
        if (rec) {
            this.openLogModal(rec);
        }
    },

    renderModalSymptomChips: function() {
        const container = document.getElementById('modal-symptoms-chip-list');
        if (!container) return;

        let html = '';
        this.symptomCategories.forEach(cat => {
            html += `
                <div style="margin-bottom: 12px;">
                    <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; display: block; margin-bottom: 6px;">
                        ${cat.label}
                    </span>
                    <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                        ${cat.symptoms.map(s => {
                            const isSelected = this.selectedSymptomsForLog.has(s);
                            const curSev = this.selectedSymptomsForLog.get(s) || 'Moderate';
                            return `
                                <div class="symptom-selectable-chip ${isSelected ? 'selected' : ''}" onclick="window.SymptomsManager.toggleSymptomChoice('${s}')">
                                    <span>${s}</span>
                                    ${isSelected ? `
                                        <select class="chip-sev-select" onclick="event.stopPropagation()" onchange="window.SymptomsManager.setSymptomSeverity('${s}', this.value)">
                                            <option value="Mild" ${curSev === 'Mild' ? 'selected' : ''}>Mild</option>
                                            <option value="Moderate" ${curSev === 'Moderate' ? 'selected' : ''}>Moderate</option>
                                            <option value="Severe" ${curSev === 'Severe' ? 'selected' : ''}>Severe</option>
                                        </select>
                                    ` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    },

    toggleSymptomChoice: function(symptomName) {
        if (this.selectedSymptomsForLog.has(symptomName)) {
            this.selectedSymptomsForLog.delete(symptomName);
        } else {
            this.selectedSymptomsForLog.set(symptomName, 'Moderate');
        }
        this.renderModalSymptomChips();
    },

    setSymptomSeverity: function(symptomName, sev) {
        this.selectedSymptomsForLog.set(symptomName, sev);
    },

    addCustomSymptom: function() {
        const customInput = document.getElementById('symptom-custom-input');
        if (!customInput || !customInput.value.trim()) return;
        const val = customInput.value.trim();
        this.selectedSymptomsForLog.set(val, 'Moderate');
        customInput.value = '';
        this.renderModalSymptomChips();
    },

    saveSymptoms: async function(event) {
        if (event) event.preventDefault();

        const notesInput = document.getElementById('symptom-notes-input');
        const painSlider = document.getElementById('symptom-pain-slider');
        const saveBtn = document.getElementById('symptom-save-btn');

        if (this.selectedSymptomsForLog.size === 0) {
            const errEl = document.getElementById('symptom-modal-error');
            if (errEl) {
                errEl.textContent = 'Please select or type at least one symptom.';
                errEl.classList.remove('hidden');
            }
            return;
        }

        const symptomNames = Array.from(this.selectedSymptomsForLog.keys()).join(', ');
        const severities = Array.from(this.selectedSymptomsForLog.values());
        const primarySeverity = severities.includes('Severe') ? 'Severe' : (severities.includes('Moderate') ? 'Moderate' : 'Mild');
        const painLevel = painSlider ? parseInt(painSlider.value, 10) : 3;
        const notes = notesInput ? notesInput.value.trim() : '';

        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving Symptoms...';
        }

        try {
            const payload = {
                symptoms: symptomNames,
                severity: primarySeverity,
                pain_level: painLevel,
                notes: notes,
                source: 'user_confirmed'
            };

            if (this.editingSymptomId) {
                await window.ApiClient.put(`/symptoms/${this.editingSymptomId}`, payload);
                window.UI.showToast('Symptom record updated.', 'success');
            } else {
                await window.ApiClient.post('/symptoms', payload);
                window.UI.showToast('Symptoms saved successfully.', 'success');
            }

            window.UI.closeModal('log-symptom-modal');
            
            // Dispatch dynamic cross-module update event
            document.dispatchEvent(new CustomEvent('femcare:symptomSaved'));

            await this.render();

            // Refresh Recommendations
            if (window.RecommendationsManager) {
                window.RecommendationsManager.render();
            }
        } catch (e) {
            console.error('[Symptoms] Save failed:', e);
            const errEl = document.getElementById('symptom-modal-error');
            if (errEl) {
                errEl.textContent = 'Failed to save symptoms. Please try again.';
                errEl.classList.remove('hidden');
            }
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save Symptoms';
            }
        }
    },

    confirmDelete: function(id) {
        window.FemCareModal.confirm({
            title: 'Delete this symptom entry?',
            message: 'This will remove the recorded symptom and refresh your personalized wellness guidance.',
            confirmText: 'Delete Entry',
            cancelText: 'Cancel',
            danger: true,
            icon: 'trash',
            onConfirm: async () => {
                try {
                    await window.ApiClient.delete(`/symptoms/${id}`);
                    window.UI.showToast('Symptom record deleted.', 'success');
                    document.dispatchEvent(new CustomEvent('femcare:symptomSaved'));
                    await this.render();
                    if (window.RecommendationsManager) window.RecommendationsManager.render();
                } catch (e) {
                    window.UI.showToast('Failed to delete symptom.', 'error');
                }
            }
        });
    },

    injectModalHtml: function() {
        if (document.getElementById('log-symptom-modal')) return;

        const modalDiv = document.createElement('div');
        modalDiv.id = 'log-symptom-modal';
        modalDiv.className = 'modal hidden';
        modalDiv.innerHTML = `
            <div class="modal-content" style="max-width: 580px; max-height: 85vh; overflow-y: auto;">
                <div class="modal-header">
                    <h3 id="symptom-modal-title" style="font-size: 20px; font-weight: 800;">Log Symptoms</h3>
                    <button class="icon-btn" onclick="window.UI.closeModal('log-symptom-modal')">✕</button>
                </div>

                <form id="symptom-log-form" onsubmit="window.SymptomsManager.saveSymptoms(event)" style="padding-top: 10px;">
                    <div id="symptom-modal-error" class="hidden" style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); color: #EF4444; padding: 10px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; margin-bottom: 16px;"></div>

                    <div class="form-group mb-3">
                        <label class="form-label" style="font-weight: 700;">Step 1: Select Experienced Symptoms & Severity</label>
                        <div id="modal-symptoms-chip-list" style="max-height: 240px; overflow-y: auto; padding: 10px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 14px; margin-bottom: 8px;"></div>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label" for="symptom-custom-input">Add Custom / Other Symptom</label>
                        <div class="flex-gap">
                            <input type="text" id="symptom-custom-input" class="form-control" placeholder="e.g. Mild lower-back tension">
                            <button type="button" class="btn btn-secondary btn-sm" onclick="window.SymptomsManager.addCustomSymptom()">Add</button>
                        </div>
                    </div>

                    <div class="form-group mb-3">
                        <div class="flex-between mb-1">
                            <label class="form-label" for="symptom-pain-slider">Overall Discomfort / Pain Level (0–10)</label>
                            <strong id="symptom-pain-display" style="color: var(--pink-deep); font-size: 14px;">3/10</strong>
                        </div>
                        <input type="range" id="symptom-pain-slider" min="0" max="10" value="3" class="form-control" style="cursor: pointer;" oninput="document.getElementById('symptom-pain-display').textContent = this.value + '/10'">
                    </div>

                    <div class="form-group mb-4">
                        <label class="form-label" for="symptom-notes-input">Notes / Clinical Observations (Optional)</label>
                        <textarea id="symptom-notes-input" class="form-control" rows="2" placeholder="e.g. Started after lunch, improved with gentle warm compress" style="border-radius: 10px; resize: vertical;"></textarea>
                    </div>

                    <div class="modal-actions" style="display: flex; gap: 10px; justify-content: flex-end;">
                        <button type="button" class="btn btn-secondary" onclick="window.UI.closeModal('log-symptom-modal')">Cancel</button>
                        <button type="submit" id="symptom-save-btn" class="btn btn-primary" style="padding: 10px 22px;">Save Symptoms</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modalDiv);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.SymptomsManager.init();
});
