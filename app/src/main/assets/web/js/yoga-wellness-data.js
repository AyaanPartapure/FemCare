// FemCare Wellness Studio — Interactive Breathing & Yoga Step Session Engine (REST API Integrated)

window.WellnessManager = {
    currentCategory: 'All',
    searchQuery: '',
    currentSessionRecordId: null,
    activeItemData: null,
    searchDebounceTimer: null,
    cachedItems: [],
    
    // Breathing Engine State
    breathingTimer: null,
    breathingElapsed: 0,
    breathingTotal: 300,
    isBreathingPaused: false,
    breathPhaseIndex: 0,
    phaseCount: 4,
    phases: [
        { name: 'Inhale', class: 'inhale', text: 'Inhale slowly through your nose...' },
        { name: 'Hold', class: 'hold', text: 'Hold your breath gently and softly...' },
        { name: 'Exhale', class: 'exhale', text: 'Release tension smoothly through your mouth...' },
        { name: 'Hold', class: 'exhale', text: 'Rest peacefully before the next cycle...' }
    ],

    // Yoga / Guided Step Engine State
    currentStepIndex: 0,
    stepTimerInterval: null,
    stepRemainingSeconds: 60,
    isStepPaused: false,

    init: function() {
        this.renderCatalog();
        this.renderHistory();
        this.renderStats();
        this.bindCategoryTabs();
    },

    bindCategoryTabs: function() {
        const tabs = document.querySelectorAll('#wellness .filter-tab');
        tabs.forEach(tab => {
            tab.onclick = (e) => {
                e.preventDefault();
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.currentCategory = tab.getAttribute('data-category') || tab.textContent.trim();
                this.renderCatalog();
            };
        });
    },

    handleSearch: function(value) {
        clearTimeout(this.searchDebounceTimer);
        this.searchDebounceTimer = setTimeout(() => {
            this.searchQuery = value.trim();
            this.renderCatalog();
        }, 300);
    },

    fetchCatalog: async function() {
        if (!window.ApiClient) return [];
        try {
            const params = {};
            if (this.currentCategory && this.currentCategory.toLowerCase() !== 'all' && this.currentCategory.toLowerCase() !== 'favorites') {
                params.category = this.currentCategory;
            }
            if (this.searchQuery) params.search = this.searchQuery;
            const res = await window.ApiClient.get('/wellness', params);
            let items = res.items || [];

            // Client-side favorites filter
            if (this.currentCategory.toLowerCase() === 'favorites') {
                items = items.filter(i => i.is_favorite);
            }

            this.cachedItems = items;
            return items;
        } catch (e) {
            console.warn('[Wellness] Error fetching catalog:', e);
            return [];
        }
    },

    getTypeIcon: function(type) {
        const icons = {
            breathing: '🫁',
            yoga: '🧘',
            meditation: '🧠'
        };
        return icons[type] || '✨';
    },

    getTypeLabel: function(type) {
        const labels = {
            breathing: 'Breathwork',
            yoga: 'Yoga Flow',
            meditation: 'Meditation'
        };
        return labels[type] || 'Guided';
    },

    getCategoryImage: function(category, fallback) {
        if (fallback) return fallback;
        const map = {
            'Sleep': 'assets/sleep.jpg',
            'Menstrual Relief': 'assets/cycle.jpg',
            'Stress': 'assets/meditation.jpg'
        };
        return map[category] || 'assets/meditation.jpg';
    },

    renderCatalog: async function() {
        const container = document.getElementById('wellness-container');
        if (!container) return;

        // Skeleton loading state
        container.style.opacity = '0.5';
        container.style.transition = 'opacity 0.2s ease';

        const items = await this.fetchCatalog();
        container.innerHTML = '';
        container.style.opacity = '1';

        if (!items || items.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 56px 20px; background: var(--bg-card); border-radius: 20px; border: 1px solid var(--border-color);">
                    <div style="width: 56px; height: 56px; border-radius: 16px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; margin: 0 auto 14px auto; font-size: 24px;">
                        ${this.currentCategory.toLowerCase() === 'favorites' ? '⭐' : '🔍'}
                    </div>
                    <h4 style="font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">
                        ${this.currentCategory.toLowerCase() === 'favorites' ? 'No favorites yet' : 'No sessions found'}
                    </h4>
                    <p class="text-sm text-secondary" style="max-width: 320px; margin: 0 auto;">
                        ${this.currentCategory.toLowerCase() === 'favorites' 
                            ? 'Tap the heart icon on any session card to save it here.' 
                            : 'Try selecting "All" or adjusting your search query.'}
                    </p>
                </div>
            `;
            return;
        }

        // Update hero card with first item
        this.updateHeroCard(items[0]);

        // Render Premium Cards with Motion System
        // Add stagger-group class to container so MotionEngine can trigger it
        container.classList.add('stagger-group');
        container.classList.remove('staggered');
        items.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'wellness-card card-interactive';

            const favClass = item.is_favorite ? 'favorited' : '';
            const favColor = item.is_favorite ? 'fill="#C96C89" stroke="#C96C89"' : 'fill="none" stroke="#6D7B8A"';
            const imgUrl = this.getCategoryImage(item.category, item.image);
            const typeIcon = this.getTypeIcon(item.type);
            const typeLabel = this.getTypeLabel(item.type);

            card.innerHTML = `
                <div class="wellness-card-image">
                    <img src="${imgUrl}" alt="${item.title}" loading="lazy">
                    <div class="card-overlay-gradient"></div>
                    <div class="wellness-card-badge">
                        <span>${typeIcon}</span>
                        ${item.duration_minutes || 5} MIN
                    </div>
                    <button class="wellness-fav-btn ${favClass}" onclick="event.stopPropagation(); window.WellnessManager.toggleFavorite('${item.id}', this)">
                        <svg width="17" height="17" viewBox="0 0 24 24" ${favColor} stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                    </button>
                </div>
                <div class="wellness-card-body">
                    <div class="wellness-card-tags">
                        <span class="tag-btn active" style="padding: 2px 8px; font-size: 10px; border-radius: 6px; cursor: default;">${item.category}</span>
                        <span class="tag-btn" style="padding: 2px 8px; font-size: 10px; border-radius: 6px; cursor: default;">${typeLabel}</span>
                        <span class="tag-btn" style="padding: 2px 8px; font-size: 10px; border-radius: 6px; cursor: default;">${item.difficulty || 'All Levels'}</span>
                    </div>
                    <h4 class="wellness-card-title">${item.title}</h4>
                    <p class="wellness-card-desc">${item.description}</p>
                    <button class="wellness-start-btn" onclick="window.WellnessManager.startSession('${item.id}')">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                        <span>Start Session</span>
                    </button>
                </div>
            `;
            container.appendChild(card);
        });

        // Trigger stagger reveal through motion engine
        requestAnimationFrame(() => {
            if (window.MotionEngine) {
                container.classList.remove('staggered');
                void container.offsetWidth;
                container.classList.add('staggered');
            }
        });
    },

    updateHeroCard: function(item) {
        if (!item) return;
        const heroDetails = document.getElementById('wellness-hero-details');
        const heroImage = document.getElementById('wellness-hero-image');
        if (!heroDetails || !heroImage) return;

        const imgUrl = this.getCategoryImage(item.category, item.image);
        const heroImg = heroImage.querySelector('img');
        if (heroImg) heroImg.src = imgUrl;

        heroDetails.innerHTML = `
            <div style="display: inline-flex; align-items: center; gap: 6px; margin-bottom: 10px;">
                <span class="tag-btn active" style="padding: 3px 10px; font-size: 10px; border-radius: 8px; cursor: default;">${item.category}</span>
                <span class="tag-btn" style="padding: 3px 10px; font-size: 10px; border-radius: 8px; cursor: default;">${item.duration_minutes || 5} MIN</span>
                <span class="tag-btn" style="padding: 3px 10px; font-size: 10px; border-radius: 8px; cursor: default;">${item.difficulty || 'All Levels'}</span>
            </div>
            <h3 style="font-family: 'DM Serif Display', Georgia, serif; font-size: 22px; font-weight: 700; color: var(--text-main); margin-bottom: 8px; line-height: 1.3;">${item.title}</h3>
            <p style="font-size: 13.5px; color: var(--text-secondary); line-height: 1.6; margin-bottom: 20px; flex: 1;">${item.description}</p>
            <button class="btn btn-primary" onclick="window.WellnessManager.startSession('${item.id}')" style="align-self: flex-start; min-width: 160px;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                <span>Begin Session</span>
            </button>
        `;
    },

    toggleFavorite: async function(contentId, btnEl) {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.post(`/wellness/${contentId}/favorite`);
            const isFav = res.is_favorite;
            if (btnEl) {
                const svg = btnEl.querySelector('svg');
                if (isFav) {
                    btnEl.classList.add('favorited');
                    if (svg) { svg.setAttribute('fill', '#C96C89'); svg.setAttribute('stroke', '#C96C89'); }
                    // Heart pop animation
                    btnEl.style.transform = 'scale(1.3)';
                    setTimeout(() => { btnEl.style.transform = ''; }, 200);
                } else {
                    btnEl.classList.remove('favorited');
                    if (svg) { svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', '#6D7B8A'); }
                }
            }
            if (window.UI) {
                window.UI.showToast(isFav ? '❤️ Added to favorites' : 'Removed from favorites', 'info');
            }
            // Refresh if on Favorites tab
            if (this.currentCategory.toLowerCase() === 'favorites') {
                setTimeout(() => this.renderCatalog(), 400);
            }
        } catch (e) {
            console.error(e);
        }
    },

    renderStats: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/wellness/sessions/history');
            const sessions = res.sessions || [];
            
            const countEl = document.getElementById('stat-sessions-count');
            const minsEl = document.getElementById('stat-total-minutes');
            const streakEl = document.getElementById('stat-streak');

            if (countEl) this.animateNumber(countEl, sessions.length);
            
            const totalMins = Math.round(sessions.reduce((sum, s) => sum + (s.duration_seconds || 300), 0) / 60);
            if (minsEl) this.animateNumber(minsEl, totalMins);

            // Calculate streak
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            let streak = 0;
            const daySet = new Set();
            sessions.forEach(s => {
                const d = new Date(s.completed_at || s.started_at);
                daySet.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
            });
            
            for (let i = 0; i < 365; i++) {
                const checkDate = new Date(today);
                checkDate.setDate(checkDate.getDate() - i);
                const key = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
                if (daySet.has(key)) {
                    streak++;
                } else if (i > 0) {
                    break;
                }
            }
            if (streakEl) this.animateNumber(streakEl, streak);
        } catch (e) {
            console.warn('[Wellness Stats]', e);
        }
    },

    animateNumber: function(el, target) {
        const duration = 600;
        const start = parseInt(el.textContent) || 0;
        const diff = target - start;
        if (diff === 0) { el.textContent = target; return; }
        const startTime = performance.now();
        
        const tick = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.round(start + diff * ease);
            if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    },

    renderHistory: async function() {
        const histContainer = document.getElementById('wellness-history-container');
        if (!histContainer || !window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/wellness/sessions/history');
            const sessions = res.sessions || [];

            if (sessions.length === 0) {
                histContainer.innerHTML = `
                    <div style="text-align: center; padding: 32px 20px;">
                        <div style="font-size: 28px; margin-bottom: 8px; opacity: 0.6;">🧘</div>
                        <p class="text-secondary text-sm">No completed wellness sessions yet. Start your first session above!</p>
                    </div>
                `;
                return;
            }

            let html = '<div style="display: flex; flex-direction: column; gap: 10px;">';
            sessions.slice(0, 8).forEach((s, idx) => {
                const dateStr = new Date(s.completed_at || s.started_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                const mins = Math.round((s.duration_seconds || 300) / 60);
                const catIcon = s.category === 'Sleep' ? '🌙' : (s.category === 'Menstrual Relief' ? '💜' : '🧘');
                
                html += `
                    <div class="history-entry card-panel flex-between" style="padding: 14px 18px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 14px; animation-delay: ${idx * 50}ms;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div class="session-type-icon ${s.category === 'Stress' ? 'breathing' : (s.category === 'Sleep' ? 'meditation' : 'yoga')}">
                                ${catIcon}
                            </div>
                            <div>
                                <strong style="color: var(--text-main); font-size: 13.5px;">${s.title || 'Wellness Session'}</strong>
                                <div class="text-xs text-secondary mt-1">${mins} mins · ${dateStr}</div>
                            </div>
                        </div>
                        <span class="tag-btn active" style="background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.3); color: #059669; font-weight: 700; font-size: 11px; cursor: default;">
                            ✓ Completed
                        </span>
                    </div>
                `;
            });
            html += '</div>';
            histContainer.innerHTML = html;
        } catch (e) {
            console.warn('[Wellness History]', e);
        }
    },

    // =========================================================================
    // START SESSION DISPATCHER (Breathing Orb vs Step-by-Step Yoga Player)
    // =========================================================================

    startSession: async function(contentId) {
        if (!contentId) contentId = 'breath-calm-5m';

        try {
            // 1. Fetch item details
            const detailRes = await window.ApiClient.get(`/wellness/${contentId}`);
            this.activeItemData = detailRes.content;
        } catch (e) {
            this.activeItemData = {
                id: contentId,
                title: '5-Minute Calming Box Breathing',
                category: 'Stress',
                type: 'breathing',
                duration_seconds: 300
            };
        }

        // 2. Start session record on backend
        try {
            const startRes = await window.ApiClient.post('/wellness/sessions/start', {
                content_id: this.activeItemData.id,
                title: this.activeItemData.title,
                category: this.activeItemData.category,
                duration_seconds: this.activeItemData.duration_seconds || 300
            });
            if (startRes && startRes.session) {
                this.currentSessionRecordId = startRes.session.id;
            }
        } catch (e) {
            console.warn('[Wellness Session] Could not register start on backend:', e);
        }

        // 3. Launch appropriate player
        if (this.activeItemData.type === 'breathing') {
            this.launchBreathingPlayer();
        } else {
            this.launchStepPlayer();
        }
    },

    // -------------------------------------------------------------------------
    // 1. Box Breathing Player
    // -------------------------------------------------------------------------

    launchBreathingPlayer: function() {
        this.breathingElapsed = 0;
        this.breathingTotal = this.activeItemData.duration_seconds || 300;
        this.isBreathingPaused = false;
        this.breathPhaseIndex = 0;
        this.phaseCount = 4;

        // Update breathing modal title dynamically
        const modalTitle = document.querySelector('#breathing-modal .breathing-modal-card h3');
        if (modalTitle) modalTitle.textContent = this.activeItemData.title || '5-Minute Reset';

        window.UI.openModal('breathing-modal');

        const activeStage = document.getElementById('breathing-active-stage');
        const completeStage = document.getElementById('breathing-complete-stage');
        const pauseBtn = document.getElementById('breathing-pause-btn');

        if (activeStage) activeStage.style.display = 'block';
        if (completeStage) completeStage.style.display = 'none';
        if (pauseBtn) pauseBtn.innerHTML = '<span>Pause</span>';

        this.updateBreathingUI();
        this.startBreathingInterval();
    },

    startBreathingInterval: function() {
        if (this.breathingTimer) clearInterval(this.breathingTimer);

        this.breathingTimer = setInterval(() => {
            if (this.isBreathingPaused) return;

            this.breathingElapsed++;
            this.phaseCount--;

            if (this.phaseCount <= 0) {
                this.breathPhaseIndex = (this.breathPhaseIndex + 1) % this.phases.length;
                this.phaseCount = 4;
            }

            this.updateBreathingUI();

            if (this.breathingElapsed >= this.breathingTotal) {
                this.completeSession('breathing-modal');
            }
        }, 1000);
    },

    updateBreathingUI: function() {
        const circle = document.getElementById('breathing-circle-indicator');
        const phaseLabel = document.getElementById('breathing-phase-label');
        const countNumber = document.getElementById('breathing-count-number');
        const instructionText = document.getElementById('breathing-instruction-text');
        const timerText = document.getElementById('breathing-timer-text');
        const progressBar = document.getElementById('breathing-progress-bar');

        const curPhase = this.phases[this.breathPhaseIndex];

        if (circle) circle.className = `breathing-circle ${curPhase.class}`;
        if (phaseLabel) phaseLabel.textContent = curPhase.name;
        if (countNumber) countNumber.textContent = this.phaseCount;
        if (instructionText) instructionText.textContent = curPhase.text;

        const remaining = Math.max(0, this.breathingTotal - this.breathingElapsed);
        const mins = Math.floor(remaining / 60);
        const secs = remaining % 60;
        if (timerText) timerText.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')} remaining`;

        const percent = Math.min(100, Math.round((this.breathingElapsed / this.breathingTotal) * 100));
        if (progressBar) progressBar.style.width = `${percent}%`;
    },

    togglePause: function() {
        this.isBreathingPaused = !this.isBreathingPaused;
        const pauseBtn = document.getElementById('breathing-pause-btn');
        if (pauseBtn) {
            pauseBtn.innerHTML = this.isBreathingPaused ? '<span>Resume</span>' : '<span>Pause</span>';
        }
    },

    endSessionConfirm: function() {
        this.isBreathingPaused = true;
        window.FemCareModal.confirm({
            title: 'End Wellness Session Early?',
            message: 'You still have time left in this session. Are you sure you want to exit?',
            confirmText: 'End Session',
            cancelText: 'Continue',
            danger: false,
            onConfirm: () => {
                this.cleanup();
                window.UI.closeModal('breathing-modal');
                if (window.UI) window.UI.showToast('Session ended.', 'info');
            },
            onCancel: () => {
                this.isBreathingPaused = false;
                const pauseBtn = document.getElementById('breathing-pause-btn');
                if (pauseBtn) pauseBtn.innerHTML = '<span>Pause</span>';
            }
        });
    },

    // -------------------------------------------------------------------------
    // 2. Step-by-Step Yoga & Guided Player (Premium Rebuild)
    // -------------------------------------------------------------------------

    launchStepPlayer: function() {
        this.currentStepIndex = 0;
        this.isStepPaused = false;
        const steps = this.activeItemData.steps || [
            { step: 1, title: 'Restorative Pose', desc: this.activeItemData.description, duration_sec: 60 }
        ];

        this.renderStepModal(steps);
        window.UI.openModal('step-session-modal');
        this.startStepTimer(steps);
    },

    renderStepModal: function(steps) {
        let modal = document.getElementById('step-session-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'step-session-modal';
            modal.className = 'modal hidden';
            document.body.appendChild(modal);
        }

        const step = steps[this.currentStepIndex];
        this.stepRemainingSeconds = step.duration_sec || 60;

        // Build progress dots
        let dotsHtml = '<div class="step-progress-dots">';
        steps.forEach((_, i) => {
            const dotClass = i < this.currentStepIndex ? 'completed' : (i === this.currentStepIndex ? 'active' : '');
            dotsHtml += `<div class="step-dot ${dotClass}"></div>`;
        });
        dotsHtml += '</div>';

        const typeIcon = this.getTypeIcon(this.activeItemData.type);

        modal.innerHTML = `
            <div class="step-session-card" style="margin: 6% auto;">
                <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: var(--blue-deep); background: var(--blue-soft); padding: 4px 12px; border-radius: 9999px; margin-bottom: 14px;">
                    ${typeIcon} ${this.activeItemData.title}
                </div>
                
                ${dotsHtml}
                
                <h3 style="font-family: 'DM Serif Display', Georgia, serif; font-size: 22px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">
                    Step ${this.currentStepIndex + 1} of ${steps.length}
                </h3>
                <h4 style="font-size: 16px; font-weight: 700; color: var(--pink-deep); margin-bottom: 8px;">
                    ${step.title}
                </h4>
                <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.6; margin-bottom: 24px; min-height: 44px; max-width: 400px; margin-left: auto; margin-right: auto;">
                    ${step.desc}
                </p>

                <!-- Timer Ring -->
                <div class="step-timer-ring">
                    <span id="step-timer-number" style="font-size: 26px; font-weight: 800; color: var(--pink-deep);">${this.stepRemainingSeconds}s</span>
                    <span style="font-size: 10px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase;">Hold</span>
                </div>

                <div class="flex-between" style="gap: 10px; margin-top: 10px;">
                    <button class="btn btn-secondary btn-sm" onclick="window.WellnessManager.prevStep()" ${this.currentStepIndex === 0 ? 'disabled' : ''} style="min-width: 100px;">
                        ← Previous
                    </button>
                    <button class="btn btn-secondary btn-sm" id="step-pause-btn" onclick="window.WellnessManager.toggleStepPause()" style="min-width: 90px;">
                        Pause
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="window.WellnessManager.nextStep()" style="min-width: 100px;">
                        ${this.currentStepIndex === steps.length - 1 ? 'Complete ✓' : 'Next →'}
                    </button>
                </div>

                <button class="btn btn-danger btn-sm" onclick="window.WellnessManager.endStepSessionConfirm()" style="margin-top: 14px; width: 100%; justify-content: center; opacity: 0.7;">
                    End Session Early
                </button>
            </div>
        `;
    },

    startStepTimer: function(steps) {
        if (this.stepTimerInterval) clearInterval(this.stepTimerInterval);

        this.stepTimerInterval = setInterval(() => {
            if (this.isStepPaused) return;

            this.stepRemainingSeconds--;
            const timerEl = document.getElementById('step-timer-number');
            if (timerEl) timerEl.textContent = `${Math.max(0, this.stepRemainingSeconds)}s`;

            if (this.stepRemainingSeconds <= 0) {
                if (this.currentStepIndex < steps.length - 1) {
                    this.nextStep();
                } else {
                    this.completeSession('step-session-modal');
                }
            }
        }, 1000);
    },

    nextStep: function() {
        const steps = this.activeItemData.steps || [];
        if (this.currentStepIndex < steps.length - 1) {
            this.currentStepIndex++;
            this.renderStepModal(steps);
            this.startStepTimer(steps);
        } else {
            this.completeSession('step-session-modal');
        }
    },

    prevStep: function() {
        const steps = this.activeItemData.steps || [];
        if (this.currentStepIndex > 0) {
            this.currentStepIndex--;
            this.renderStepModal(steps);
            this.startStepTimer(steps);
        }
    },

    toggleStepPause: function() {
        this.isStepPaused = !this.isStepPaused;
        const btn = document.getElementById('step-pause-btn');
        if (btn) btn.textContent = this.isStepPaused ? 'Resume' : 'Pause';
    },

    endStepSessionConfirm: function() {
        this.isStepPaused = true;
        if (window.FemCareModal && window.FemCareModal.confirm) {
            window.FemCareModal.confirm({
                title: 'End Session Early?',
                message: 'You still have steps remaining. Are you sure?',
                confirmText: 'End Session',
                cancelText: 'Continue',
                danger: false,
                onConfirm: () => {
                    this.cleanup();
                    window.UI.closeModal('step-session-modal');
                    if (window.UI) window.UI.showToast('Session ended.', 'info');
                },
                onCancel: () => {
                    this.isStepPaused = false;
                }
            });
        } else {
            this.cleanup();
            window.UI.closeModal('step-session-modal');
        }
    },

    // -------------------------------------------------------------------------
    // Session Completion Handlers
    // -------------------------------------------------------------------------

    completeSession: async function(modalIdToClose = null) {
        this.cleanup();

        if (this.currentSessionRecordId && window.ApiClient) {
            try {
                await window.ApiClient.post(`/wellness/sessions/${this.currentSessionRecordId}/complete`);
            } catch (e) {
                console.warn('[Wellness Session] Complete API error:', e);
            }
        }

        if (modalIdToClose && modalIdToClose !== 'breathing-modal') {
            // Show completion state in step modal
            const modal = document.getElementById(modalIdToClose);
            if (modal) {
                modal.innerHTML = `
                    <div class="step-session-card" style="margin: 6% auto;">
                        <div class="session-complete-badge">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </div>
                        <h3 style="font-family: 'DM Serif Display', Georgia, serif; font-size: 26px; color: var(--text-main); margin-bottom: 8px;">
                            Session Complete! 🎉
                        </h3>
                        <p style="font-size: 14px; color: var(--text-secondary); margin-bottom: 24px; line-height: 1.6;">
                            ${this.activeItemData?.title || 'Wellness session'} has been recorded to your wellness history.
                        </p>
                        <button class="btn btn-primary" onclick="window.UI.closeModal('${modalIdToClose}')" style="min-width: 160px;">
                            <span>Done</span>
                        </button>
                    </div>
                `;
            }
        }

        // If breathing modal, show complete stage
        const activeStage = document.getElementById('breathing-active-stage');
        const completeStage = document.getElementById('breathing-complete-stage');
        if (activeStage && completeStage && modalIdToClose === 'breathing-modal') {
            activeStage.style.display = 'none';
            completeStage.style.display = 'block';
        }

        if (window.UI) window.UI.showToast(`✨ Session completed: ${this.activeItemData?.title || 'Wellness'}!`, 'success');
        
        // Refresh data
        this.renderHistory();
        this.renderStats();
        
        // Dispatch event for other modules
        document.dispatchEvent(new CustomEvent('femcare:sessionCompleted', {
            detail: { title: this.activeItemData?.title, category: this.activeItemData?.category }
        }));
    },

    finishModal: function() {
        this.cleanup();
        window.UI.closeModal('breathing-modal');
    },

    cleanup: function() {
        if (this.breathingTimer) {
            clearInterval(this.breathingTimer);
            this.breathingTimer = null;
        }
        if (this.stepTimerInterval) {
            clearInterval(this.stepTimerInterval);
            this.stepTimerInterval = null;
        }
        this.isBreathingPaused = false;
        this.isStepPaused = false;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.WellnessManager.init();
});
