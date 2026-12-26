/**
 * FemCare — Centralized Route Motion Engine & Unique Emblem System
 * route-transition-manager.js
 * 
 * Renders a unique animated SVG emblem and mini-scene for EVERY route
 * while keeping identical design system palette, easing, and timing.
 */

(function () {
    'use strict';

    class FemCareRouteTransitionManager {
        constructor() {
            this.isNavigating = false;
            this.visitedRoutesInSession = new Set();
            this.activeTimeout = null;
            this.container = null;

            this.THEMES = {
                'dashboard': { name: 'daily-briefing', fullDuration: 950, fastDuration: 500, title: 'Dashboard', subtitle: 'Compiling personal health overview...' },
                'live-health': { name: 'bio-signal', fullDuration: 2700, fastDuration: 850, title: 'Live Health Telemetry', subtitle: 'Connecting live health signals...' },
                'health-trends': { name: 'data-flow', fullDuration: 950, fastDuration: 500, title: 'Health Trends', subtitle: 'Preparing longitudinal data trends...' },
                'menstrual': { name: 'cycle-rhythm', fullDuration: 1050, fastDuration: 500, title: 'Cycle Tracking', subtitle: 'Loading cycle rhythm & calendar...' },
                'symptoms': { name: 'health-log', fullDuration: 850, fastDuration: 450, title: 'Symptom History', subtitle: 'Retrieving health log history...' },
                'cdss': { name: 'assessments', fullDuration: 950, fastDuration: 500, title: 'Assessments & CDSS', subtitle: 'Preparing structured health review...' },
                'assessments': { name: 'assessments', fullDuration: 950, fastDuration: 500, title: 'Assessments & CDSS', subtitle: 'Preparing structured health review...' },
                'lifestage': { name: 'life-stage', fullDuration: 1000, fastDuration: 500, title: 'Life Stage Intelligence', subtitle: 'Loading life journey tracking...' },
                'pcos': { name: 'pattern-pcos', fullDuration: 950, fastDuration: 500, title: 'PCOS Pattern Awareness', subtitle: 'Preparing metabolic pattern engine...' },
                'thyroid': { name: 'pattern-thyroid', fullDuration: 950, fastDuration: 500, title: 'Thyroid Pattern Awareness', subtitle: 'Preparing endocrine pattern engine...' },
                'early-puberty': { name: 'development-growth', fullDuration: 1100, fastDuration: 550, title: 'Early Puberty Pattern Awareness', subtitle: 'Preparing growth & development tracking...' },
                'menopause': { name: 'pattern-menopause', fullDuration: 1100, fastDuration: 550, title: 'Menopause & Midlife Health', subtitle: 'Preparing transition tracking & midlife journey...' },
                'stress-sleep': { name: 'calm-recovery', fullDuration: 950, fastDuration: 450, title: 'Stress & Sleep', subtitle: 'Loading recovery & sleep rhythm...' },
                'activity': { name: 'movement', fullDuration: 850, fastDuration: 450, title: 'Daily Movement & Activity', subtitle: 'Loading daily activity metrics...' },
                'nutrition': { name: 'nourishment', fullDuration: 900, fastDuration: 450, title: 'Nutrition & Hydration', subtitle: 'Preparing nourishment & water log...' },
                'wellness': { name: 'reset-calm', fullDuration: 1100, fastDuration: 500, title: 'Wellness Studio', subtitle: 'Preparing calming studio session...' },
                'ai-insights': { name: 'pattern-intelligence', fullDuration: 1000, fastDuration: 500, title: 'AI Insights', subtitle: 'Synthesizing health patterns...' },
                'ai-assistant': { name: 'conversation', fullDuration: 1400, fastDuration: 650, title: 'FemiAI Assistant', subtitle: 'Connecting health assistant...' },
                'ai-assistant-view': { name: 'intelligence-network', fullDuration: 1800, fastDuration: 800, title: 'FemiAI Workspace', subtitle: 'Connecting health intelligence network...' },
                'femiai-workspace': { name: 'intelligence-network', fullDuration: 1800, fastDuration: 800, title: 'FemiAI Workspace', subtitle: 'Connecting health intelligence network...' },
                'reports': { name: 'document', fullDuration: 950, fastDuration: 450, title: 'Health Reports', subtitle: 'Preparing clinical summary report...' },
                'report': { name: 'document', fullDuration: 950, fastDuration: 450, title: 'Health Reports', subtitle: 'Preparing clinical summary report...' },
                'alerts': { name: 'notifications', fullDuration: 850, fastDuration: 400, title: 'Health Alerts', subtitle: 'Retrieving health notifications...' },
                'notifications': { name: 'notifications', fullDuration: 850, fastDuration: 400, title: 'Health Alerts', subtitle: 'Retrieving health notifications...' },
                'profile': { name: 'profile', fullDuration: 850, fastDuration: 400, title: 'User Profile', subtitle: 'Loading user profile & settings...' },
                'settings': { name: 'settings', fullDuration: 850, fastDuration: 400, title: 'Settings', subtitle: 'Loading platform customization...' }
            };

            document.addEventListener('DOMContentLoaded', () => this.initContainer());
        }

        initContainer() {
            if (this.container) return;
            this.container = document.getElementById('rt-overlay-container');
            if (!this.container) {
                this.container = document.createElement('div');
                this.container.id = 'rt-overlay-container';
                document.body.appendChild(this.container);
            }
        }

        async navigate(targetRouteId, performDomSwitch) {
            if (!targetRouteId) return;

            if (this.isNavigating) {
                console.log(`[RouteTransitionManager] Navigation in progress for ${targetRouteId}.`);
                return;
            }
            this.isNavigating = true;

            const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (prefersReduced) {
                if (typeof performDomSwitch === 'function') performDomSwitch();
                this.isNavigating = false;
                return;
            }

            this.initContainer();

            const isFirstVisit = !this.visitedRoutesInSession.has(targetRouteId);
            this.visitedRoutesInSession.add(targetRouteId);

            const theme = this.THEMES[targetRouteId] || { name: 'default', fullDuration: 850, fastDuration: 450, title: 'FemCare', subtitle: 'Loading view...' };
            const duration = isFirstVisit ? theme.fullDuration : theme.fastDuration;

            this.triggerTactileFeedback(targetRouteId);
            this.renderTransitionScene(targetRouteId, theme, isFirstVisit);
            this.container.classList.add('active');

            const switchDelay = Math.max(150, Math.floor(duration * 0.65));

            setTimeout(() => {
                try {
                    if (typeof performDomSwitch === 'function') performDomSwitch();
                    this.triggerCardStaggerReveal(targetRouteId);
                } catch (err) {
                    console.error('[RouteTransitionManager] Error during DOM switch:', err);
                    this.isNavigating = false;
                    if (this.container) this.container.classList.remove('active');
                }
            }, switchDelay);

            if (this.activeTimeout) clearTimeout(this.activeTimeout);
            this.activeTimeout = setTimeout(() => {
                if (this.container) this.container.classList.remove('active');
                setTimeout(() => {
                    if (this.container) this.container.innerHTML = '';
                    this.isNavigating = false;
                }, 300);
            }, duration);
        }

        triggerTactileFeedback(targetRouteId) {
            document.querySelectorAll('.nav-item').forEach(nav => {
                if (nav.getAttribute('data-target') === targetRouteId) {
                    nav.style.transform = 'scale(0.97)';
                    setTimeout(() => nav.style.transform = '', 180);
                }
            });

            const activeSec = document.querySelector('.view-section.active');
            if (activeSec) {
                activeSec.style.transition = 'transform 0.2s ease, opacity 0.2s ease';
                activeSec.style.transform = 'scale(0.995)';
                activeSec.style.opacity = '0.92';
                setTimeout(() => {
                    activeSec.style.transform = '';
                    activeSec.style.opacity = '';
                }, 300);
            }
        }

        /**
         * Renders the UNIQUE SVG Emblem & Scene for each route
         */
        renderTransitionScene(targetRouteId, theme, isFirstVisit) {
            const emblemHTML = this.getUniqueRouteEmblemSVG(targetRouteId);

            // Special Scene for Live Health
            if (targetRouteId === 'live-health' && isFirstVisit) {
                let bandStatusText = '● FemCare Band Standby';
                let isBandLive = false;
                if (window.FemCareBandManager && window.FemCareBandManager.state) {
                    isBandLive = window.FemCareBandManager.state.isConnected;
                    bandStatusText = isBandLive ? '● FemCare Band Live Telemetry' : '● FemCare Band Standby';
                }

                let hrVal = '-- bpm', spo2Val = '--%', hrvVal = '-- ms', edaVal = '-- µS', tempVal = '-- °C';
                if (window.StateManager && window.StateManager.getLatestWearableReading) {
                    const r = window.StateManager.getLatestWearableReading();
                    if (r) {
                        if (r.heart_rate) hrVal = `${Math.round(r.heart_rate)} bpm`;
                        if (r.spo2) spo2Val = `${r.spo2.toFixed(1)}%`;
                        if (r.hrv) hrvVal = `${Math.round(r.hrv)} ms`;
                        if (r.eda || r.gsr) edaVal = `${(r.eda || r.gsr).toFixed(1)} µS`;
                        if (r.skin_temp || r.temperature) tempVal = `${(r.skin_temp || r.temperature).toFixed(1)} °C`;
                    }
                }

                this.container.innerHTML = `
                    <div class="rt-backdrop"></div>
                    <div class="rt-ambient-pink"></div>
                    <div class="rt-ambient-blue"></div>

                    <div class="rt-stage">
                        <div class="rt-emblem-wrapper">
                            ${emblemHTML}
                        </div>

                        <h3 class="rt-title">Live Health Telemetry</h3>
                        <div class="rt-subtitle">
                            <span class="rt-status-pill">
                                <span class="rt-status-dot" style="background: ${isBandLive ? '#059669' : '#C96C89'};"></span>
                                ${bandStatusText}
                            </span>
                        </div>

                        <div class="rt-telemetry-container">
                            <div class="rt-particle"></div>
                            <div class="rt-particle blue" style="animation-delay: 0.6s;"></div>
                            <svg class="rt-signal-svg" viewBox="0 0 480 60">
                                <path class="rt-ppg-line" d="M0,30 L60,30 L80,30 L95,8 L110,48 L125,20 L135,35 L145,30 L220,30 L235,10 L250,50 L265,22 L275,35 L285,30 L480,30" />
                                <path class="rt-eda-line" d="M0,40 Q90,20 180,38 T360,25 T480,35" />
                            </svg>
                        </div>

                        <div class="rt-metrics-row">
                            <div class="rt-metric-chip"><span style="color: #C96C89;">❤️</span><span>${hrVal}</span></div>
                            <div class="rt-metric-chip"><span style="color: #2B7EA1;">🫁</span><span>${spo2Val}</span></div>
                            <div class="rt-metric-chip"><span style="color: #7E22CE;">📊</span><span>${hrvVal}</span></div>
                            <div class="rt-metric-chip"><span style="color: #059669;">⚡</span><span>${edaVal}</span></div>
                            <div class="rt-metric-chip"><span style="color: #EA580C;">🌡️</span><span>${tempVal}</span></div>
                        </div>
                    </div>
                `;
                return;
            }

            // Standard Route Scene
            this.container.innerHTML = `
                <div class="rt-backdrop"></div>
                <div class="rt-ambient-pink" style="opacity: 0.5;"></div>
                <div class="rt-ambient-blue" style="opacity: 0.5;"></div>
                <div class="rt-stage">
                    <div class="rt-emblem-wrapper">
                        ${emblemHTML}
                    </div>
                    <h3 class="rt-title">${theme.title}</h3>
                    <p class="rt-subtitle">${theme.subtitle}</p>
                </div>
            `;
        }

        /**
         * Returns the precise UNIQUE SVG Emblem for each route
         */
        getUniqueRouteEmblemSVG(routeId) {
            switch (routeId) {
                case 'dashboard':
                    // Personal Health Overview: Converging satellites into ring
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <circle cx="50" cy="50" r="34" stroke="#F4AFC3" stroke-width="3" class="rt-draw-path" />
                            <circle cx="50" cy="50" r="16" fill="url(#grad-dash)" />
                            <circle cx="50" cy="16" r="6" fill="#C96C89" class="rt-converge-node" style="--dx: 0px; --dy: -18px;" />
                            <circle cx="84" cy="50" r="6" fill="#9BE0F7" class="rt-converge-node" style="--dx: 18px; --dy: 0px;" />
                            <circle cx="50" cy="84" r="6" fill="#7E22CE" class="rt-converge-node" style="--dx: 0px; --dy: 18px;" />
                            <circle cx="16" cy="50" r="6" fill="#059669" class="rt-converge-node" style="--dx: -18px; --dy: 0px;" />
                            <defs>
                                <linearGradient id="grad-dash" x1="34" y1="34" x2="66" y2="66">
                                    <stop stop-color="#F4AFC3" /><stop offset="1" stop-color="#9BE0F7" />
                                </linearGradient>
                            </defs>
                        </svg>
                    `;

                case 'live-health':
                    // Live Biometric Signal: Pulse heart + PPG stroke
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M50 82C50 82 18 60 18 36C18 24 28 16 40 16C46 16 50 19 50 19C50 19 54 16 60 16C72 16 82 24 82 36C82 60 50 82 50 82Z" stroke="#C96C89" stroke-width="3.5" class="rt-draw-path" />
                            <path d="M22 50 L38 50 L44 32 L52 64 L60 42 L66 50 L78 50" stroke="#F4AFC3" stroke-width="3" stroke-linecap="round" class="rt-draw-path rt-draw-delay-1" />
                            <circle cx="66" cy="50" r="4" fill="#059669" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'health-trends':
                case 'trends':
                    // Data Trend Graph: Grid + 3 points + rising line
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M20 80 L80 80" stroke="#E2E8F0" stroke-width="2" />
                            <path d="M20 20 L20 80" stroke="#E2E8F0" stroke-width="2" />
                            <path d="M20 68 L42 50 L64 56 L82 24" stroke="#9BE0F7" stroke-width="3.5" stroke-linecap="round" class="rt-draw-path" />
                            <circle cx="20" cy="68" r="4" fill="#2B7EA1" />
                            <circle cx="42" cy="50" r="4" fill="#2B7EA1" />
                            <circle cx="64" cy="56" r="4" fill="#2B7EA1" />
                            <circle cx="82" cy="24" r="6" fill="#C96C89" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'menstrual':
                case 'cycle':
                    // Menstrual Cycle Rhythm: Circular ring + traveling pink node + markers
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <circle cx="50" cy="50" r="36" stroke="rgba(244,175,195,0.3)" stroke-width="4" />
                            <circle cx="50" cy="50" r="36" stroke="#C96C89" stroke-width="4" stroke-linecap="round" stroke-dasharray="140 80" class="rt-spin-ring" />
                            <circle cx="50" cy="14" r="6" fill="#F4AFC3" class="rt-pulse-node" />
                            <circle cx="50" cy="50" r="10" fill="#9BE0F7" />
                        </svg>
                    `;

                case 'symptoms':
                    // Symptom Record: Document outline + checkmark + log dots
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <rect x="24" y="18" width="52" height="66" rx="12" stroke="#223042" stroke-width="3" class="rt-draw-path" />
                            <line x1="36" y1="34" x2="64" y2="34" stroke="#9BE0F7" stroke-width="3" stroke-linecap="round" />
                            <line x1="36" y1="48" x2="56" y2="48" stroke="#F4AFC3" stroke-width="3" stroke-linecap="round" />
                            <path d="M36 64 L44 70 L64 46" stroke="#059669" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" class="rt-draw-path rt-draw-delay-1" />
                        </svg>
                    `;

                case 'cdss':
                case 'assessments':
                    // Structured Health Review: 3 stacked step cards checking
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <rect x="22" y="20" width="56" height="16" rx="6" fill="rgba(155,224,247,0.4)" stroke="#9BE0F7" stroke-width="2" />
                            <rect x="22" y="42" width="56" height="16" rx="6" fill="rgba(244,175,195,0.4)" stroke="#F4AFC3" stroke-width="2" />
                            <rect x="22" y="64" width="56" height="16" rx="6" fill="rgba(201,108,137,0.15)" stroke="#C96C89" stroke-width="2.5" />
                            <path d="M64 70 L70 76 L82 60" stroke="#059669" stroke-width="3" stroke-linecap="round" class="rt-draw-path rt-draw-delay-1" />
                        </svg>
                    `;

                case 'lifestage':
                    // Life Journey: Horizontal timeline line + stage nodes
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M14 50 Q32 30 50 50 T86 50" stroke="#9BE0F7" stroke-width="3.5" stroke-linecap="round" class="rt-draw-path" />
                            <circle cx="20" cy="46" r="5" fill="#F4AFC3" />
                            <circle cx="40" cy="42" r="5" fill="#C96C89" />
                            <circle cx="60" cy="54" r="7" fill="#9BE0F7" class="rt-pulse-node" />
                            <circle cx="80" cy="48" r="5" fill="#7E22CE" />
                        </svg>
                    `;

                case 'early-puberty':
                    // Early Puberty Pattern Awareness: Vertical measurement line + milestones + growth curve
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <!-- Ruler line -->
                            <line x1="26" y1="18" x2="26" y2="82" stroke="#223042" stroke-width="3" stroke-linecap="round" class="rt-draw-path" />
                            <line x1="26" y1="30" x2="36" y2="30" stroke="#223042" stroke-width="2" />
                            <line x1="26" y1="50" x2="36" y2="50" stroke="#223042" stroke-width="2" />
                            <line x1="26" y1="70" x2="36" y2="70" stroke="#223042" stroke-width="2" />
                            <!-- Rising Growth Curve -->
                            <path d="M26 76 C42 76, 52 50, 78 24" stroke="#F4AFC3" stroke-width="3.5" stroke-linecap="round" class="rt-draw-path rt-draw-delay-1" />
                            <!-- Milestone Dots -->
                            <circle cx="38" cy="68" r="4.5" fill="#9BE0F7" />
                            <circle cx="54" cy="48" r="4.5" fill="#9BE0F7" />
                            <circle cx="78" cy="24" r="6.5" fill="#C96C89" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'menopause':
                    // Menopause & Midlife Health: Transitioning cycle arc + 3 life-stage continuum nodes
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M 18,50 A 32,32 0 1,1 82,50" stroke="url(#grad-meno-path)" stroke-width="4" stroke-linecap="round" class="rt-draw-path" />
                            <path d="M 18,50 C 18,75 50,85 82,85" stroke="#9BE0F7" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 4" class="rt-draw-path rt-draw-delay-1" />
                            <circle cx="20" cy="50" r="6" fill="#F4AFC3" class="rt-pulse-node" />
                            <circle cx="50" cy="18" r="7" fill="#C96C89" class="rt-pulse-node" />
                            <circle cx="82" cy="50" r="6" fill="#2B7EA1" class="rt-pulse-node" />
                            <defs>
                                <linearGradient id="grad-meno-path" x1="18" y1="50" x2="82" y2="50">
                                    <stop stop-color="#F4AFC3" /><stop offset="0.5" stop-color="#C96C89" /><stop offset="1" stop-color="#9BE0F7" />
                                </linearGradient>
                            </defs>
                        </svg>
                    `;

                case 'pcos':
                    // PCOS Pattern Awareness: Cycle ring + irregular pattern nodes
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <circle cx="50" cy="50" r="32" stroke="#9BE0F7" stroke-width="3" stroke-dasharray="8 6" class="rt-spin-ring" />
                            <circle cx="28" cy="36" r="5" fill="#F4AFC3" />
                            <circle cx="72" cy="36" r="5" fill="#F4AFC3" />
                            <circle cx="50" cy="78" r="5" fill="#F4AFC3" />
                            <circle cx="50" cy="50" r="8" fill="#C96C89" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'thyroid':
                    // Thyroid Pattern Awareness: Abstract butterfly health lobes + TSH lab line
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M28 34 C16 42, 18 64, 36 68 C44 70, 48 60, 50 54 C52 60, 56 70, 64 68 C82 64, 84 42, 72 34 C62 26, 54 36, 50 44 C46 36, 38 26, 28 34 Z" fill="rgba(244,175,195,0.3)" stroke="#F4AFC3" stroke-width="2.8" />
                            <line x1="20" y1="50" x2="80" y2="50" stroke="#9BE0F7" stroke-width="2.5" stroke-dasharray="4 4" />
                            <circle cx="50" cy="50" r="6" fill="#7E22CE" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'stress-sleep':
                    // Stress & Sleep: Breathing orb + crescent line + sleep waves
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <circle cx="50" cy="50" r="28" fill="rgba(155,224,247,0.35)" stroke="#9BE0F7" stroke-width="2" class="rt-breath-orb" />
                            <path d="M60 28 C44 28, 34 40, 34 56 C34 72, 44 80, 60 80 C50 74, 46 62, 46 54 C46 42, 52 32, 60 28 Z" fill="#2B7EA1" />
                            <path d="M66 40 Q74 36 82 40" stroke="#F4AFC3" stroke-width="2.5" stroke-linecap="round" />
                            <path d="M68 52 Q76 48 84 52" stroke="#F4AFC3" stroke-width="2.5" stroke-linecap="round" />
                        </svg>
                    `;

                case 'activity':
                    // Movement: Motion ring path + traveling speed dot
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M20 50 A30 30 0 1 1 80 50 A30 30 0 1 1 20 50" stroke="rgba(249,115,22,0.25)" stroke-width="4" />
                            <path d="M20 50 A30 30 0 0 1 70 26" stroke="#EA580C" stroke-width="4" stroke-linecap="round" class="rt-draw-path" />
                            <circle cx="70" cy="26" r="6" fill="#EA580C" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'nutrition':
                    // Hydration & Nourishment: Water drop outline + ripple + plate arc
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M50 20 C50 20, 28 44, 28 60 C28 72, 38 82, 50 82 C62 82, 72 72, 72 60 C72 44, 50 20, 50 20 Z" stroke="#9BE0F7" stroke-width="3" fill="rgba(155,224,247,0.25)" class="rt-draw-path" />
                            <circle cx="50" cy="62" r="8" fill="#2B7EA1" opacity="0.6" />
                            <path d="M24 84 Q50 92 76 84" stroke="#059669" stroke-width="3" stroke-linecap="round" />
                        </svg>
                    `;

                case 'wellness':
                    // Wellness Studio: Calming breathing orb + petal halo
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <circle cx="50" cy="50" r="32" fill="rgba(244,175,195,0.3)" stroke="#F4AFC3" stroke-width="2.5" class="rt-breath-orb" />
                            <circle cx="50" cy="50" r="18" fill="rgba(155,224,247,0.4)" stroke="#9BE0F7" stroke-width="2" />
                            <circle cx="50" cy="50" r="6" fill="#C96C89" />
                        </svg>
                    `;

                case 'ai-insights':
                    // Pattern Intelligence: 4 data points forming an insight graph + central spark
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <polygon points="50,18 80,48 50,78 20,48" stroke="#9BE0F7" stroke-width="2.5" class="rt-draw-path" />
                            <circle cx="50" cy="18" r="4" fill="#C96C89" />
                            <circle cx="80" cy="48" r="4" fill="#C96C89" />
                            <circle cx="50" cy="78" r="4" fill="#C96C89" />
                            <circle cx="20" cy="48" r="4" fill="#C96C89" />
                            <circle cx="50" cy="48" r="8" fill="#7E22CE" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'ai-assistant':
                    // Conversation + Health Context: Flowing data dots + conversation bubble mark
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M24 28 C24 20, 36 18, 50 18 C64 18, 76 20, 76 28 C76 44, 64 52, 50 52 C44 52, 38 56, 32 60 C34 54, 32 52, 24 48 C24 42, 24 34, 24 28 Z" stroke="#C96C89" stroke-width="3" fill="rgba(244,175,195,0.2)" class="rt-draw-path" />
                            <circle cx="40" cy="35" r="3.5" fill="#C96C89" />
                            <circle cx="50" cy="35" r="3.5" fill="#9BE0F7" />
                            <circle cx="60" cy="35" r="3.5" fill="#7E22CE" />
                        </svg>
                    `;

                case 'ai-assistant-view':
                case 'femiai-workspace':
                    // FemiAI Workspace: Connected Health Intelligence Network (5 nodes converging)
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <line x1="50" y1="50" x2="20" y2="24" stroke="#F4AFC3" stroke-width="2" class="rt-draw-path" />
                            <line x1="50" y1="50" x2="80" y2="24" stroke="#9BE0F7" stroke-width="2" class="rt-draw-path" />
                            <line x1="50" y1="50" x2="84" y2="66" stroke="#7E22CE" stroke-width="2" class="rt-draw-path" />
                            <line x1="50" y1="50" x2="16" y2="66" stroke="#059669" stroke-width="2" class="rt-draw-path" />
                            <line x1="50" y1="50" x2="50" y2="84" stroke="#EA580C" stroke-width="2" class="rt-draw-path" />
                            
                            <circle cx="20" cy="24" r="5" fill="#F4AFC3" />
                            <circle cx="80" cy="24" r="5" fill="#9BE0F7" />
                            <circle cx="84" cy="66" r="5" fill="#7E22CE" />
                            <circle cx="16" cy="66" r="5" fill="#059669" />
                            <circle cx="50" cy="84" r="5" fill="#EA580C" />
                            
                            <circle cx="50" cy="50" r="12" fill="url(#grad-ws)" class="rt-pulse-node" />
                            <defs>
                                <linearGradient id="grad-ws" x1="38" y1="38" x2="62" y2="62">
                                    <stop stop-color="#C96C89" /><stop offset="1" stop-color="#7E22CE" />
                                </linearGradient>
                            </defs>
                        </svg>
                    `;

                case 'reports':
                case 'report':
                    // Health Summary Document: Lines aligning into rows within document frame
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <rect x="24" y="16" width="52" height="68" rx="10" stroke="#223042" stroke-width="3" class="rt-draw-path" />
                            <line x1="34" y1="32" x2="66" y2="32" stroke="#9BE0F7" stroke-width="3" stroke-linecap="round" />
                            <line x1="34" y1="44" x2="60" y2="44" stroke="#F4AFC3" stroke-width="3" stroke-linecap="round" />
                            <line x1="34" y1="56" x2="52" y2="56" stroke="#9BE0F7" stroke-width="3" stroke-linecap="round" />
                            <circle cx="60" cy="68" r="8" fill="#059669" />
                            <path d="M56 68 L59 71 L65 65" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    `;

                case 'alerts':
                case 'notifications':
                    // Attention Item: Bell outline + pulse ring
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M50 20 C42 20, 34 26, 34 38 L34 54 L26 64 L74 64 L66 54 L66 38 C66 26, 58 20, 50 20 Z" stroke="#C96C89" stroke-width="3" fill="rgba(244,175,195,0.2)" class="rt-draw-path" />
                            <path d="M44 68 C44 72, 47 75, 50 75 C53 75, 56 72, 56 68" stroke="#C96C89" stroke-width="3" stroke-linecap="round" />
                            <circle cx="66" cy="26" r="5" fill="#EA580C" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'profile':
                    // User Profile: Minimal user circle + preference ring
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <circle cx="50" cy="50" r="34" stroke="#9BE0F7" stroke-width="3" />
                            <circle cx="50" cy="40" r="12" stroke="#223042" stroke-width="3" fill="rgba(244,175,195,0.3)" />
                            <path d="M30 70 C30 58, 40 54, 50 54 C60 54, 70 58, 70 70" stroke="#223042" stroke-width="3" stroke-linecap="round" />
                        </svg>
                    `;

                case 'settings':
                    // Settings: 3 toggle sliders
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <line x1="24" y1="30" x2="76" y2="30" stroke="#E2E8F0" stroke-width="4" stroke-linecap="round" />
                            <line x1="24" y1="50" x2="76" y2="50" stroke="#E2E8F0" stroke-width="4" stroke-linecap="round" />
                            <line x1="24" y1="70" x2="76" y2="70" stroke="#E2E8F0" stroke-width="4" stroke-linecap="round" />
                            
                            <circle cx="38" cy="30" r="6" fill="#C96C89" />
                            <circle cx="62" cy="50" r="6" fill="#9BE0F7" />
                            <circle cx="44" cy="70" r="6" fill="#7E22CE" />
                        </svg>
                    `;

                case 'privacy':
                    // Privacy & Consent: Protective Shield + Lock + Protected Central Data Node
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M50 14 L80 26 C80 54 66 74 50 84 C34 74 20 54 20 26 Z" stroke="#C96C89" stroke-width="3.5" fill="rgba(244,175,195,0.2)" class="rt-draw-path" />
                            <rect x="38" y="48" width="24" height="20" rx="5" fill="#223042" stroke="#9BE0F7" stroke-width="2" class="rt-draw-path rt-draw-delay-1" />
                            <path d="M42 48 V38 C42 33.5 45.5 30 50 30 C54.5 30 58 33.5 58 38 V48" stroke="#9BE0F7" stroke-width="3" stroke-linecap="round" fill="none" class="rt-draw-path rt-draw-delay-1" />
                            <circle cx="50" cy="58" r="3.5" fill="#F4AFC3" class="rt-pulse-node" />
                        </svg>
                    `;

                case 'help':
                case 'faq':
                    // Guidance & Answers: Speech Bubble + Question Mark morphing into Answer Check
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 100 100" fill="none">
                            <path d="M22 28 C22 20 34 16 50 16 C66 16 78 20 78 28 C78 44 66 52 50 52 C44 52 38 56 30 62 C32 55 30 52 22 46 C22 40 22 32 22 28 Z" stroke="#9BE0F7" stroke-width="3.5" fill="rgba(155,224,247,0.25)" class="rt-draw-path" />
                            <path d="M44 32 C44 27 56 27 56 33 C56 38 50 40 50 44" stroke="#C96C89" stroke-width="3.5" stroke-linecap="round" fill="none" class="rt-draw-path rt-draw-delay-1" />
                            <circle cx="50" cy="49" r="2.5" fill="#C96C89" />
                            <path d="M60 62 L66 68 L78 52" stroke="#059669" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" class="rt-draw-path rt-draw-delay-2" />
                        </svg>
                    `;

                default:
                    // Generic FemCare Brand Drop Mark (Fallback)
                    return `
                        <svg class="rt-emblem-svg" viewBox="0 0 32 32" fill="none">
                            <path d="M16 2L4 14C4 20.6274 9.37258 26 16 26C22.6274 26 28 20.6274 28 14L16 2Z" fill="url(#rt-grad-std)" />
                            <defs>
                                <linearGradient id="rt-grad-std" x1="4" y1="2" x2="28" y2="26" gradientUnits="userSpaceOnUse">
                                    <stop stop-color="#F4AFC3" />
                                    <stop offset="1" stop-color="#9BE0F7" />
                                </linearGradient>
                            </defs>
                        </svg>
                    `;
            }
        }

        triggerCardStaggerReveal(targetRouteId) {
            const section = document.getElementById(targetRouteId);
            if (!section) return;

            const cards = section.querySelectorAll('.card-panel, .metric-card, .lifestage-module-card, .wellness-card, .history-entry');
            cards.forEach((card, idx) => {
                card.style.opacity = '0';
                card.style.transform = 'translateY(14px) scale(0.985)';
                card.style.transition = 'opacity 0.35s cubic-bezier(0.22, 1, 0.36, 1), transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)';

                setTimeout(() => {
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0) scale(1)';
                }, Math.min(idx * 65, 300));
            });
        }
    }

    // Expose Global Singleton
    window.FemCareRouteTransitionManager = new FemCareRouteTransitionManager();
})();
