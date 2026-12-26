/**
 * FemCare — Digital Health Genesis Engine & Auth State Orchestrator
 * app-boot-manager.js
 * 
 * Orchestrates:
 * 1. Full-viewport opening sequence (14 phases)
 * 2. 550-700ms brand composition hold
 * 3. Auth-dependent transition (Unauthenticated -> Login Transform; Authenticated -> App Morph)
 * 4. Post-Authentication activation choreography (Login/Register success -> Personalization -> App Shell)
 */

(function () {
    'use strict';

    class AppBootManager {
        constructor() {
            this.bootStartTime = Date.now();
            this.isInitialized = false;
            this.isSkipped = false;
            this.bootTimeoutId = null;

            // Session Motion Memory check
            const hasPlayedSessionBoot = sessionStorage.getItem('femcare_boot_played');
            this.isFullCinematic = !hasPlayedSessionBoot;
            sessionStorage.setItem('femcare_boot_played', 'true');

            // Opening duration target (4100ms full genesis, 1500ms compressed)
            this.minDuration = this.isFullCinematic ? 4100 : 1500;
            this.maxTimeout = 6500;

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.startBootSequence());
            } else {
                this.startBootSequence();
            }
        }

        startBootSequence() {
            const bootOverlay = document.getElementById('auth-loading-screen');
            if (!bootOverlay) return;

            // Keyboard skip listener
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !this.isSkipped && !this.isInitialized) {
                    this.triggerSkip();
                }
            });

            // Check reduced motion preference
            const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (prefersReduced) {
                bootOverlay.classList.add('boot-reduced-motion');
                this.minDuration = 300;
            } else if (!this.isFullCinematic) {
                bootOverlay.classList.add('boot-fast-mode');
            }

            // Fail-safe timeout
            this.bootTimeoutId = setTimeout(() => {
                if (!this.isInitialized) {
                    console.warn('[AppBootManager] Boot initialization timeout. Resolving state.');
                    if (window.AuthManager && window.AuthManager.currentUser) {
                        this.resolveBootSuccess();
                    } else {
                        this.resolveBootImmediateLogin();
                    }
                }
            }, 3000);

            // Execute auth initialization in parallel
            this.executeAppInitialization();
        }

        triggerSkip() {
            this.isSkipped = true;
            const bootOverlay = document.getElementById('auth-loading-screen');
            if (bootOverlay) {
                bootOverlay.classList.add('boot-fast-mode');
            }
            if (this.isInitialized) {
                this.resolveBootTransition();
            } else {
                this.resolveBootImmediateLogin();
            }
        }

        async executeAppInitialization() {
            try {
                if (window.AuthManager && typeof window.AuthManager.init === 'function') {
                    await window.AuthManager.init();
                }
                const isAuthenticated = window.AuthManager && window.AuthManager.currentUser;
                if (!isAuthenticated) {
                    this.resolveBootImmediateLogin();
                } else {
                    this.resolveBootSuccess();
                }
            } catch (err) {
                console.error('[AppBootManager] Initialization error:', err);
                this.resolveBootImmediateLogin();
            }
        }

        resolveBootImmediateLogin() {
            if (this.isInitialized) return;
            this.isInitialized = true;
            if (this.bootTimeoutId) clearTimeout(this.bootTimeoutId);

            const bootOverlay = document.getElementById('auth-loading-screen');
            if (bootOverlay) {
                bootOverlay.classList.add('boot-complete');
                bootOverlay.style.display = 'none';
                bootOverlay.style.pointerEvents = 'none';
            }

            if (window.AuthManager) {
                window.AuthManager.showAuthView('login');
            }
        }

        resolveBootSuccess() {
            if (this.isInitialized) return;
            this.isInitialized = true;

            if (this.bootTimeoutId) clearTimeout(this.bootTimeoutId);

            const elapsed = Date.now() - this.bootStartTime;
            const remaining = this.isSkipped ? 0 : Math.max(0, this.minDuration - elapsed);

            // Complete opening sequence then hold final composition for 600ms before transition
            setTimeout(() => {
                this.holdBrandComposition();
            }, remaining);
        }

        holdBrandComposition() {
            const bootOverlay = document.getElementById('auth-loading-screen');
            const progressLine = document.getElementById('boot-progress-fill');
            const statusText = document.getElementById('boot-status-text');

            if (progressLine) progressLine.style.width = '100%';

            const isAuthenticated = window.AuthManager && window.AuthManager.currentUser;
            if (statusText) {
                statusText.textContent = isAuthenticated ? 'Welcome back' : 'FemCare Ready';
            }

            // CRITICAL REQUIREMENT: Hold completed brand composition for 600ms so user can appreciate it
            const holdTime = (this.isSkipped || !this.isFullCinematic) ? 150 : 600;
            setTimeout(() => {
                this.resolveBootTransition();
            }, holdTime);
        }

        resolveBootTransition() {
            const isAuthenticated = window.AuthManager && window.AuthManager.currentUser;
            if (isAuthenticated) {
                this.animateFLIPMorphToApp();
            } else {
                this.animateCinematicToLogin();
            }
        }

        animateCinematicToLogin() {
            const bootOverlay = document.getElementById('auth-loading-screen');
            if (bootOverlay) {
                bootOverlay.classList.add('boot-to-login-morph');
            }

            // Reveal Login Auth view smoothly
            if (window.AuthManager) {
                window.AuthManager.showAuthView('login');
            }

            setTimeout(() => {
                if (bootOverlay) {
                    bootOverlay.classList.add('boot-complete');
                    bootOverlay.style.display = 'none';
                    bootOverlay.style.pointerEvents = 'none';
                }
            }, 650);
        }

        animateFLIPMorphToApp() {
            const bootOverlay = document.getElementById('auth-loading-screen');
            const appContainer = document.querySelector('.app-container');

            if (bootOverlay) {
                bootOverlay.classList.add('boot-morphing');
            }

            if (appContainer) {
                appContainer.style.display = 'flex';
                appContainer.style.opacity = '1';
            }

            const activeSection = document.querySelector('.view-section.active') || document.getElementById('dashboard');
            const targetId = activeSection ? activeSection.id : 'dashboard';
            if (window.MotionEngine) {
                window.MotionEngine.revealSection(targetId);
            }

            setTimeout(() => {
                if (bootOverlay) {
                    bootOverlay.classList.add('boot-complete');
                    bootOverlay.style.display = 'none';
                    bootOverlay.style.pointerEvents = 'none';
                }
            }, 650);
        }

        /**
         * Triggered post-login or post-registration for a 1.8-2.4s activation sequence
         */
        playPostAuthActivation(userName, isNewRegistration = false) {
            const bootOverlay = document.getElementById('auth-loading-screen');
            if (!bootOverlay) return;

            // Reset overlay classes for activation sequence
            bootOverlay.style.display = 'flex';
            bootOverlay.style.pointerEvents = 'auto';
            bootOverlay.className = 'boot-screen-overlay post-auth-activation';

            const firstName = userName ? userName.split(' ')[0] : 'Member';
            const greetingTitle = isNewRegistration ? `Welcome to FemCare, ${firstName}` : `Welcome back, ${firstName}`;

            bootOverlay.innerHTML = `
                <div class="boot-backdrop"></div>
                <div class="boot-ambient-pink"></div>
                <div class="boot-ambient-blue"></div>

                <div class="boot-depth-stage">
                    <div class="boot-ignition-wave post-auth-ring"></div>
                    <div class="boot-stage">
                        <div class="boot-logo-wrapper">
                            <div class="boot-halo-ring halo-1"></div>
                            <div class="boot-halo-ring halo-2"></div>
                            <svg width="84" height="84" viewBox="0 0 32 32" fill="none" class="boot-brand-mark post-auth-logo">
                                <defs>
                                    <linearGradient id="post-logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stop-color="#C96C89" />
                                        <stop offset="100%" stop-color="#F4AFC3" />
                                    </linearGradient>
                                </defs>
                                <path d="M16 28 C9.5 21.5 4.5 16.5 4.5 11 C4.5 6.5 8 3.5 12.5 3.5 C14.8 3.5 15.8 4.8 16 5.8 C16.2 4.8 17.2 3.5 19.5 3.5 C24 3.5 27.5 6.5 27.5 11 C27.5 16.5 22.5 21.5 16 28 Z" fill="url(#post-logo-grad)" />
                                <path d="M10.5 16 C12 16 13 13.5 14.5 11.5 C16 9.5 17.5 19 19 14 C20 10.5 21 16 22.5 16" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                                <circle cx="16" cy="6.5" r="1.8" fill="#FFFFFF" />
                            </svg>
                        </div>
                        <h2 class="post-auth-greeting">${greetingTitle}</h2>
                        <p class="post-auth-subtext">Initializing your personal health environment...</p>
                    </div>
                </div>
            `;

            // Hold personalized greeting for 550ms before morphing into app shell
            setTimeout(() => {
                this.animateFLIPMorphToApp();
            }, 1800);
        }

        showErrorState() {
            const bootOverlay = document.getElementById('auth-loading-screen');
            if (!bootOverlay) return;

            bootOverlay.innerHTML = `
                <div class="boot-stage" style="text-align: center;">
                    <div style="width: 56px; height: 56px; border-radius: 18px; background: rgba(239, 68, 68, 0.12); color: #DC2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                    </div>
                    <h3 style="font-size: 18px; font-weight: 800; color: #223042; margin-bottom: 6px;">We couldn't finish loading FemCare</h3>
                    <p style="font-size: 13px; color: #64748B; margin-bottom: 20px;">Please check your connection and retry.</p>
                    <div style="display: flex; gap: 10px; justify-content: center;">
                        <button class="btn btn-secondary btn-sm" onclick="window.location.reload()">Retry Loading</button>
                        <button class="btn btn-primary btn-sm" onclick="if(window.AuthManager) window.AuthManager.showAuthView('login')">Return to Login</button>
                    </div>
                </div>
            `;
        }
    }

    window.AppBootManager = new AppBootManager();
})();
