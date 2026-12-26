// FemCare Main Application Controller, SPA Router, Avatar Dropdown & Dynamic Metadata Engine

document.addEventListener('DOMContentLoaded', () => {
    // 1. Navigation & Route Dictionary
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.view-section');
    const pageTitleEl = document.getElementById('page-title');

    const ROUTE_CONFIG = {
        'ai-assistant': { title: 'FemiAI Workspace', docTitle: 'FemCare — FemiAI Workspace' },
        'ai-assistant-view': { title: 'FemiAI Workspace', docTitle: 'FemCare — FemiAI Workspace' },
        'dashboard': { title: 'Dashboard', docTitle: 'FemCare — Dashboard' },

        'live-health': { title: 'Live Health', docTitle: 'FemCare — Live Health' },
        'health-trends': { title: 'Health Trends', docTitle: 'FemCare — Health Trends' },
        'menstrual': { title: 'Cycle Tracking', docTitle: 'FemCare — Cycle Health' },
        'symptoms': { title: 'Symptom History', docTitle: 'FemCare — Symptom History' },
        'cdss': { title: 'Assessments & CDSS', docTitle: 'FemCare — Clinical Assessments' },
        'assessments': { title: 'Assessments & CDSS', docTitle: 'FemCare — Clinical Assessments' },
        'lifestage': { title: 'Life Stage Intelligence', docTitle: 'FemCare — Life Stage Intelligence' },
        'pcos': { title: 'PCOS Pattern Awareness', docTitle: 'FemCare — PCOS Pattern Awareness' },
        'thyroid': { title: 'Thyroid Pattern Awareness', docTitle: 'FemCare — Thyroid Pattern Awareness' },
        'early-puberty': { title: 'Early Puberty Pattern Awareness', docTitle: 'FemCare — Early Puberty Pattern Awareness' },
        'menopause': { title: 'Menopause & Midlife Health', docTitle: 'FemCare — Menopause & Midlife Health' },
        'pregnancy': { title: 'Pregnancy Support', docTitle: 'FemCare — Pregnancy Support' },
        'stress-sleep': { title: 'Stress & Sleep', docTitle: 'FemCare — Stress & Sleep' },
        'activity': { title: 'Daily Movement & Activity', docTitle: 'FemCare — Movement & Activity' },
        'nutrition': { title: 'Nutrition & Hydration', docTitle: 'FemCare — Nutrition & Hydration' },
        'recommendations': { title: 'Recommendations', docTitle: 'FemCare — Recommendations' },
        'wellness': { title: 'Wellness Content', docTitle: 'FemCare — Wellness' },
        'report': { title: 'Health Reports', docTitle: 'FemCare — Health Reports' },
        'reports': { title: 'Health Reports', docTitle: 'FemCare — Health Reports' },
        'alerts': { title: 'Health Alerts', docTitle: 'FemCare — Health Alerts' },
        'notifications': { title: 'Notifications & Alerts', docTitle: 'FemCare — Notifications' },
        'device': { title: 'FemCare Band Companion', docTitle: 'FemCare — Band Companion' },
        'profile': { title: 'User Profile', docTitle: 'FemCare — Profile' },
        'settings': { title: 'Settings', docTitle: 'FemCare — Settings' },
        'privacy': { title: 'Privacy & Consent', docTitle: 'FemCare — Privacy & Consent' },
        'help': { title: 'Help / FAQ', docTitle: 'FemCare — Help & FAQ' }
    };

    // 2. Profile / Avatar Dropdown Manager (Closed by Default)
    let profileMenuOpen = false;
    const avatarWrapper = document.getElementById('header-avatar-wrapper');
    const avatarBtn = document.getElementById('global-user-avatar');
    const avatarDropdown = document.getElementById('avatar-dropdown-menu');

    window.closeAvatarDropdown = () => {
        profileMenuOpen = false;
        if (avatarDropdown) {
            avatarDropdown.classList.remove('open');
            avatarDropdown.classList.add('hidden');
        }
        if (avatarWrapper) avatarWrapper.classList.remove('menu-open');
        if (avatarBtn) avatarBtn.setAttribute('aria-expanded', 'false');
    };

    window.openAvatarDropdown = () => {
        profileMenuOpen = true;
        if (avatarDropdown) {
            avatarDropdown.classList.remove('hidden');
            avatarDropdown.classList.add('open');
        }
        if (avatarWrapper) avatarWrapper.classList.add('menu-open');
        if (avatarBtn) avatarBtn.setAttribute('aria-expanded', 'true');
    };

    window.toggleAvatarDropdown = (e) => {
        if (e) e.stopPropagation();
        if (profileMenuOpen) {
            window.closeAvatarDropdown();
        } else {
            window.openAvatarDropdown();
        }
    };

    // Ensure dropdown is strictly closed on start
    window.closeAvatarDropdown();

    // Bind Single Avatar Click Listener
    if (avatarBtn) {
        avatarBtn.onclick = (e) => {
            window.toggleAvatarDropdown(e);
        };
    }

    // Bind Menu Item Navigation Listeners
    if (avatarDropdown) {
        avatarDropdown.querySelectorAll('[data-nav]').forEach(item => {
            item.onclick = (e) => {
                e.stopPropagation();
                const target = item.getAttribute('data-nav');
                window.closeAvatarDropdown();
                window.navigateToRoute(target);
            };
        });

        const logoutBtn = document.getElementById('avatar-logout-btn');
        if (logoutBtn) {
            logoutBtn.onclick = (e) => {
                e.stopPropagation();
                window.closeAvatarDropdown();
                if (window.AuthManager) window.AuthManager.logout();
            };
        }
    }

    // Global Click Outside Listener
    document.addEventListener('click', (e) => {
        if (profileMenuOpen && avatarWrapper && !avatarWrapper.contains(e.target)) {
            window.closeAvatarDropdown();
        }
    });

    // Global Escape Key Listener
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && profileMenuOpen) {
            window.closeAvatarDropdown();
        }
    });

    // 3. SPA Route Navigation Controller
    const performDomSwitch = (targetId) => {
        const targetSection = document.getElementById(targetId);
        if (!targetSection) {
            console.warn(`Route not found: ${targetId}`);
            if (window.UI) window.UI.showToast('Page not implemented yet.', 'warning');
            return;
        }

        // Active Nav item highlight
        navItems.forEach(nav => nav.classList.remove('active'));
        document.querySelectorAll(`.nav-item[data-target="${targetId}"]`).forEach(n => n.classList.add('active'));

        // View section switch with animation
        sections.forEach(sec => sec.classList.remove('active'));
        targetSection.classList.add('active');

        // Reset scroll position to top cleanly
        window.scrollTo({ top: 0, behavior: 'instant' });
        const scrollArea = document.querySelector('.content-scroll-area');
        if (scrollArea) scrollArea.scrollTop = 0;

        // Dynamic Document Title
        const cfg = ROUTE_CONFIG[targetId] || { title: 'Dashboard', docTitle: 'FemCare — Dashboard' };
        document.title = cfg.docTitle;

        // Header Title transition animation (180–220ms)
        if (pageTitleEl) {
            pageTitleEl.style.opacity = '0';
            pageTitleEl.style.transform = 'translateY(4px)';
            pageTitleEl.style.transition = 'opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1), transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)';
            setTimeout(() => {
                pageTitleEl.textContent = cfg.title;
                pageTitleEl.style.opacity = '1';
                pageTitleEl.style.transform = 'translateY(0)';
            }, 35);
        }

        // Route-specific module activations
        if (targetId === 'dashboard' && window.GreetingEngine) {
            window.GreetingEngine.updateGreeting();
        }
        if (targetId === 'health-trends' && window.HealthTrendsManager) {
            window.HealthTrendsManager.onRouteActivated();
        }
        if (targetId === 'menstrual' && window.CycleTracker) {
            window.CycleTracker.render();
        }
        if (targetId === 'stress-sleep' && window.RecommendationsManager) {
            loadRecommendations();
        }
        if (targetId === 'wellness' && window.RecommendationsManager) {
            window.RecommendationsManager.renderInContainer(document.getElementById('wellness-recommendations-container'));
        }
        if ((targetId === 'reports' || targetId === 'report') && window.HealthReportManager) {
            window.HealthReportManager.render();
        }
        if ((targetId === 'alerts' || targetId === 'notifications') && window.NotificationsManager) {
            window.NotificationsManager.render();
        }
        if (targetId === 'symptoms' && window.SymptomsManager) window.SymptomsManager.render();
        if (targetId === 'nutrition' && window.NutritionTracker) window.NutritionTracker.render();
        if (targetId === 'wellness' && window.WellnessManager) { window.WellnessManager.renderCatalog(); window.WellnessManager.renderHistory(); window.WellnessManager.renderStats(); }
        if (targetId === 'ai-insights' && window.AIInsightsManager) window.AIInsightsManager.loadAssessment();
        if ((targetId === 'ai-assistant' || targetId === 'ai-assistant-view') && window.FemiAIWorkspace) window.FemiAIWorkspace.onRouteActivated();

        if (targetId === 'lifestage' && window.LifeStageEngine) window.LifeStageEngine.render();
        if (targetId === 'pcos' && window.PCOSAssessmentManager) window.PCOSAssessmentManager.render();
        if (targetId === 'thyroid' && window.ThyroidAssessmentManager) window.ThyroidAssessmentManager.render();
        if (targetId === 'early-puberty' && window.EarlyPubertyManager) window.EarlyPubertyManager.onRouteActivated();
        if (targetId === 'menopause' && window.MenopauseManager) window.MenopauseManager.loadData();
        if (targetId === 'live-health' && window.LiveHealthManager) window.LiveHealthManager.onRouteActivated();
        if (targetId !== 'live-health' && window.LiveHealthManager) window.LiveHealthManager.onRouteDeactivated();
        if (targetId === 'cdss' || targetId === 'assessments') loadAssessments();
        if (targetId === 'recommendations') loadRecommendations();
        if (targetId === 'profile') loadProfileForm();
        if (targetId === 'device' && window.FemCareBandManager) window.FemCareBandManager.renderDevicePage();
        if (targetId === 'privacy' && window.PrivacyManager) window.PrivacyManager.render();
        if (targetId === 'admin' && window.AdminDashboardManager) window.AdminDashboardManager.render();




        if ((targetId === 'live-health' || targetId === 'dashboard') && window.resizeCanvas) {
            setTimeout(() => window.resizeCanvas(), 50);
        }

        // Trigger motion system for the activated section
        setTimeout(() => {
            if (window.MotionEngine) {
                window.MotionEngine.revealSection(targetId);
            }
            // Scroll content area to top on nav
            const scrollArea = document.querySelector('.content-scroll-area');
            if (scrollArea) scrollArea.scrollTop = 0;
        }, 60);
    };

    window.navigateToRoute = (targetId, skipTransition = false) => {
        if (!targetId) return;
        window.closeAvatarDropdown();

        // 1. Authentication Route Gate
        const isAuthenticated = window.AuthManager && window.AuthManager.currentUser && window.AuthManager.getAuthState() === 'authenticated';
        if (!isAuthenticated) {
            console.warn(`[RouteGuard] Navigation to '${targetId}' blocked. User not authenticated.`);
            if (window.AuthManager) {
                window.AuthManager.showAuthView('login');
                if (window.UI) window.UI.showToast('Please sign in to access FemCare features.', 'info');
            }
            return;
        }

        // 2. Administrator RBAC Gate
        if (targetId === 'admin') {
            const user = window.AuthManager.currentUser;
            const isAdmin = user && ((user.role || '').toUpperCase() === 'ADMIN' || user.is_admin);
            if (!isAdmin) {
                if (window.UI) window.UI.showToast('Access restricted: System Administrator privileges required.', 'warning');
                return;
            }
        }

        if (!skipTransition && window.FemCareRouteTransitionManager) {
            window.FemCareRouteTransitionManager.navigate(targetId, () => performDomSwitch(targetId));
        } else {
            performDomSwitch(targetId);
        }
    };


    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetId = item.getAttribute('data-target');
            window.navigateToRoute(targetId);
        });
    });

    // 4. Logo Home Navigation
    window.handleLogoClick = () => {
        if (window.AuthManager && window.AuthManager.currentUser) {
            window.navigateToRoute('dashboard');
        } else {
            if (window.AuthManager) window.AuthManager.showAuthView('login');
        }
    };

    // 5. Deep-linking to Trends for a specific metric
    window.openTrendsForMetric = (metricId) => {
        window.navigateToRoute('health-trends');
        setTimeout(() => {
            if (window.HealthTrendsManager) {
                window.HealthTrendsManager.selectMetric(metricId);
            }
        }, 50);
    };

    // 6. Data Engine Updates Listener
    document.addEventListener('femcare:dataUpdated', (e) => {
        const data = e.detail;
        updateGlobalDeviceUI(data);
        updateDashboardMetrics(data);
        updateLiveHealthMetrics(data);
    });

    function updateVal(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    }

    function updateValHTML(id, html) {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
    }

    function updateGlobalDeviceUI(data) {
        if (window.FemCareBandManager && typeof window.FemCareBandManager.updateGlobalPillUI === 'function') {
            window.FemCareBandManager.updateGlobalPillUI();
            window.FemCareBandManager.updateDevicePageUI();
        }

        const isConnected = data.deviceStatus === 'CONNECTED';

        // FemiAI Workspace Hero Band Badge
        const wsBandTitle = document.getElementById('ws-band-title');
        const wsBandSub = document.getElementById('ws-band-sub');
        if (wsBandTitle) wsBandTitle.textContent = isConnected ? "FemCare Band" : "FemCare Band (Offline)";
        if (wsBandSub) wsBandSub.textContent = isConnected ? "Live Telemetry Active" : "Band Disconnected • Stored History";

        const devConnBtn = document.getElementById('device-connect-btn');
        if (devConnBtn) devConnBtn.textContent = isConnected ? "Disconnect Band" : "Connect / Pair Band";
    }


    function formatRelativeTime(isoOrDate) {
        if (!isoOrDate) return 'No Data';
        const d = new Date(isoOrDate);
        if (isNaN(d.getTime())) return 'No Data';
        const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
        if (diffSec < 45) return 'Just now';
        if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
        if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
        return `${Math.floor(diffSec / 86400)}d ago`;
    }

    function updateDashboardMetrics(data) {
        const isConnected = data.deviceStatus === 'CONNECTED';
        const live = data.live;
        const history = data.history || [];
        const last = history.length > 0 ? history[history.length - 1] : live;

        const badgeHr = document.getElementById('badge-hr-card');
        const badgeGsr = document.getElementById('badge-gsr-card');
        const badgeHrv = document.getElementById('badge-hrv-card');
        const badgeTemp = document.getElementById('badge-temp-card');

        const isPoorContact = data.signalQuality === 'POOR_CONTACT' || data.signalQuality === 'Poor';

        if (isPoorContact) {
            updateVal('val-hr', '-- bpm');
            updateValHTML('val-hr-card', '⚠️ <span class="unit">Adjust Band</span>');
            updateValHTML('val-gsr', '⚠️ <span class="unit">Adjust Band</span>');
            updateValHTML('val-hrv', '⚠️ <span class="unit">Adjust Band</span>');
            updateValHTML('val-temp', '⚠️ <span class="unit">Adjust Band</span>');

            [badgeHr, badgeGsr, badgeHrv, badgeTemp].forEach(b => {
                if (b) {
                    b.textContent = 'Poor Contact';
                    b.className = 'metric-badge badge-warning';
                }
            });
            return;
        }

        if (isConnected && live) {
            updateVal('val-hr', (live.hr !== null && live.hr !== undefined) ? `${live.hr} bpm` : '-- bpm');
            updateValHTML('val-hr-card', (live.hr !== null && live.hr !== undefined) ? `${live.hr} <span class="unit">bpm</span>` : `-- <span class="unit">bpm</span>`);
            updateValHTML('val-gsr', (live.gsr !== null && live.gsr !== undefined) ? `${typeof live.gsr === 'number' ? live.gsr.toFixed(1) : live.gsr} <span class="unit">µS</span>` : `-- <span class="unit">µS</span>`);
            updateValHTML('val-hrv', (live.hrv !== null && live.hrv !== undefined) ? `${live.hrv} <span class="unit">ms</span>` : `-- <span class="unit">ms</span>`);
            updateValHTML('val-temp', (live.temp !== null && live.temp !== undefined) ? `${typeof live.temp === 'number' ? live.temp.toFixed(1) : live.temp} <span class="unit">°C</span>` : `-- <span class="unit">°C</span>`);

            [badgeHr, badgeGsr, badgeHrv, badgeTemp].forEach(b => {
                if (b) {
                    b.textContent = 'Live Telemetry';
                    b.className = 'metric-badge badge-live';
                }
            });
        } else if (last) {
            const hr = last.heart_rate ?? last.hr ?? null;
            const gsr = last.gsr ?? null;
            const hrv = last.hrv ?? null;
            const temp = last.temperature ?? last.temp ?? null;
            const relTime = formatRelativeTime(last.timestamp || last.created_at || data.lastSyncTime);

            updateVal('val-hr', hr !== null ? `${hr} bpm` : '-- bpm');
            updateValHTML('val-hr-card', hr !== null ? `${hr} <span class="unit">bpm</span>` : `-- <span class="unit">bpm</span>`);
            updateValHTML('val-gsr', gsr !== null ? `${typeof gsr === 'number' ? gsr.toFixed(1) : gsr} <span class="unit">µS</span>` : `-- <span class="unit">µS</span>`);
            updateValHTML('val-hrv', hrv !== null ? `${hrv} <span class="unit">ms</span>` : `-- <span class="unit">ms</span>`);
            updateValHTML('val-temp', temp !== null ? `${typeof temp === 'number' ? temp.toFixed(1) : temp} <span class="unit">°C</span>` : `-- <span class="unit">°C</span>`);

            [badgeHr, badgeGsr, badgeHrv, badgeTemp].forEach(b => {
                if (b) {
                    b.textContent = `Last Synced ${relTime}`;
                    b.className = 'metric-badge badge-synced';
                }
            });
        } else {
            updateVal('val-hr', '-- bpm');
            updateValHTML('val-hr-card', '-- <span class="unit">bpm</span>');
            updateValHTML('val-gsr', '-- <span class="unit">µS</span>');
            updateValHTML('val-hrv', '-- <span class="unit">ms</span>');
            updateValHTML('val-temp', '-- <span class="unit">°C</span>');

            [badgeHr, badgeGsr, badgeHrv, badgeTemp].forEach(b => {
                if (b) {
                    b.textContent = 'No Data';
                    b.className = 'metric-badge badge-nodata';
                }
            });
        }
    }




    function updateLiveHealthMetrics(data) {
        if (data.mode === 'LIVE' && data.live) {
            updateVal('val-hr-live', data.live.hr);
            updateVal('val-gsr-live', typeof data.live.gsr === 'number' ? data.live.gsr.toFixed(1) : data.live.gsr);
            updateVal('val-temp-live', typeof data.live.temp === 'number' ? data.live.temp.toFixed(1) : data.live.temp);
        }
    }

    // 7. Device Management (Single Central Source of Truth)
    window.connectBand = async () => {
        if (window.FemCareBandManager) await window.FemCareBandManager.pairBand();
        else if (window.DataEngine) await window.DataEngine.connectDevice();
    };

    window.disconnectBand = async () => {
        if (window.FemCareBandManager) await window.FemCareBandManager.disconnectBand();
        else if (window.DataEngine) await window.DataEngine.disconnectDevice();
    };

    window.syncBand = async () => {
        if (window.FemCareBandManager) await window.FemCareBandManager.persistSnapshotToBackend();
        else if (window.DataEngine) await window.DataEngine.syncNow();
    };


    // 8. Assessments Loader
    async function loadAssessments() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/assessments');
            const pcos = res.pcos_awareness;
            const thyroid = res.thyroid_awareness;
            
            const pcosEl = document.getElementById('pcos-assessment-status');
            if (pcosEl && pcos) pcosEl.textContent = pcos.status_label;
            const thyroidEl = document.getElementById('thyroid-assessment-status');
            if (thyroidEl && thyroid) thyroidEl.textContent = thyroid.status_label;
        } catch (e) {
            console.warn('[Assessments]', e);
        }
    }

    // 9. Recommendations Loader
    async function loadRecommendations() {
        if (!window.ApiClient) return;
        try {
            // Prefer the centralized RecommendationsManager rendering (includes wellness video UI)
            const container = document.getElementById('recommendations-container');
            if (window.RecommendationsManager && container) {
                await window.RecommendationsManager.renderInContainer(container);
                return;
            }

            // Fallback: fetch and render simple list
            const res = await window.ApiClient.get('/recommendations');
            if (!container || !res.recommendations) return;

            let html = '<div class="rec-grid">';
            res.recommendations.forEach(r => {
                html += `
                    <div class="rec-card card-panel" style="padding: 20px;">
                        <div class="rec-img pink-tint" style="width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; background: var(--pink-soft); color: var(--pink-deep);">
                            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                        </div>
                        <div class="rec-info" style="flex: 1;">
                            <div class="flex-between mb-1">
                                <span class="tag-btn active" style="padding: 2px 8px; font-size: 11px; cursor: default;">${r.category}</span>
                            </div>
                            <h4 style="font-size: 15px; font-weight: 700; margin-bottom: 4px;">${r.title}</h4>
                            <p class="text-sm text-secondary mb-3">${r.summary}</p>
                            ${r.video_resources && r.video_resources.length ? `
                                <div style="background: rgba(240,248,255,0.95); border: 1px solid rgba(96,165,250,0.22); border-radius: 14px; padding: 12px; margin-bottom: 12px;">
                                    <strong style="display:block; font-size: 13px; margin-bottom: 8px; color: var(--text-main);">Suggested Videos</strong>
                                    <ul style="margin: 0; padding-left: 18px; color: var(--text-secondary); font-size: 13px; line-height: 1.6;">
                                        ${r.video_resources.map(v => `<li style="margin-bottom: 6px;"><a href="${v.url}" target="_blank" rel="noopener noreferrer" style="color: var(--pink-deep); text-decoration: none;">${v.id}. ${v.url}</a></li>`).join('')}
                                    </ul>
                                </div>
                            ` : ''}
                            <button class="btn btn-secondary btn-sm" onclick="handleRecAction('${r.action_type}', '${r.content_id || ''}')">${r.action_label}</button>
                        </div>
                    </div>
                `;
            });
            html += '</div>';
            container.innerHTML = html;
        } catch (e) {
            console.warn('[Recommendations]', e);
        }
    }

    window.handleRecAction = (type, contentId) => {
        if (type === 'session' && window.WellnessManager && contentId) {
            window.WellnessManager.startSession(contentId);
        } else if (type === 'trends') {
            window.openTrendsForMetric(contentId || 'stress');
        } else if (type === 'nutrition') {
            window.navigateToRoute('nutrition');
        } else if (type === 'link' && contentId) {
            window.open(contentId, '_blank', 'noopener,noreferrer');
        }
    };

    // 10. Life Stage Handlers
    window.togglePregnancySupportMode = () => {
        const isPreg = window.AuthManager?.currentUser?.life_stage === 'Pregnancy Support';
        window.FemCareModal.confirmPregnancySupport({
            currentStatus: isPreg,
            onConfirm: async () => {
                const newStage = isPreg ? 'Menstrual / Reproductive Years' : 'Pregnancy Support';
                try {
                    const res = await window.ApiClient.put('/users/me', { life_stage: newStage });
                    if (window.AuthManager) window.AuthManager.currentUser = res.user;
                    if (window.UI) window.UI.showToast(`Life stage updated to ${newStage}.`, 'success');
                    
                    const pregBtn = document.getElementById('lifestage-preg-btn');
                    if (pregBtn) {
                        pregBtn.textContent = newStage === 'Pregnancy Support' ? 'Disable Mode' : 'Enable Support Mode';
                    }
                    const stageBadge = document.getElementById('lifestage-active-badge');
                    if (stageBadge) stageBadge.textContent = newStage;
                } catch (e) {
                    if (window.UI) window.UI.showToast('Could not update life stage.', 'error');
                }
            }
        });
    };

    // 11. Cycle Data Loader
    async function loadCycleData() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/cycles/current');
            const c = res.cycle;
            if (!c) return;

            updateVal('cycle-day-val', `Day ${c.cycle_day}`);
            updateVal('cycle-phase-val', c.current_phase);
            updateVal('cycle-fertility-val', c.fertility_window);
            updateVal('next-period-val', c.next_period_prediction);
        } catch (e) {
            console.warn('[Cycles]', e);
        }
    }

    // 12. Profile Form Loader & Saver
    async function loadProfileForm() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/users/me');
            const u = res.user;
            if (!u) return;

            const nameInput = document.getElementById('profile-name-input');
            const dobInput = document.getElementById('profile-dob-input');
            const heightInput = document.getElementById('profile-height-input');
            const weightInput = document.getElementById('profile-weight-input');
            const lifeStageSelect = document.getElementById('profile-lifestage-select');
            const goalsInput = document.getElementById('profile-goals-input');
            const nameDisplay = document.getElementById('profile-name-display');
            const emailDisplay = document.getElementById('profile-email-display');

            if (nameInput) nameInput.value = u.full_name || '';
            if (dobInput) dobInput.value = u.date_of_birth || '';
            if (heightInput) heightInput.value = (u.height !== null && u.height !== undefined) ? u.height : '';
            if (weightInput) weightInput.value = (u.weight !== null && u.weight !== undefined) ? u.weight : '';
            if (lifeStageSelect && u.life_stage) lifeStageSelect.value = u.life_stage;
            if (goalsInput) goalsInput.value = u.health_goals || '';
            if (nameDisplay) nameDisplay.textContent = u.full_name || 'FemCare Member';
            if (emailDisplay) emailDisplay.textContent = u.email || '';

            const bmiEl = document.getElementById('profile-bmi-val');
            if (bmiEl) {
                if (u.bmi) {
                    const cat = u.bmi_category || 'Normal';
                    bmiEl.textContent = `BMI ${u.bmi} · ${cat}`;
                } else {
                    bmiEl.textContent = 'BMI --';
                }
            }
        } catch (e) {
            console.warn('[Profile]', e);
        }
    }

    window.saveProfile = async () => {
        const saveBtn = document.getElementById('profile-save-btn');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving Changes...';
        }

        try {
            const heightVal = document.getElementById('profile-height-input')?.value;
            const weightVal = document.getElementById('profile-weight-input')?.value;

            const payload = {
                full_name: document.getElementById('profile-name-input')?.value,
                date_of_birth: document.getElementById('profile-dob-input')?.value || null,
                height: heightVal ? parseFloat(heightVal) : null,
                weight: weightVal ? parseFloat(weightVal) : null,
                life_stage: document.getElementById('profile-lifestage-select')?.value,
                health_goals: document.getElementById('profile-goals-input')?.value
            };

            const res = await window.ApiClient.patch('/users/me', payload);
            if (window.UI) window.UI.showToast('Profile updated successfully.', 'success');
            if (window.AuthManager) window.AuthManager.currentUser = res.user;
            
            if (window.GreetingEngine) window.GreetingEngine.updateGreeting();

            const nameDisplay = document.getElementById('profile-name-display');
            if (nameDisplay) nameDisplay.textContent = res.user.full_name;

            const avatarEl = document.getElementById('global-user-avatar');
            if (avatarEl && res.user.full_name) {
                avatarEl.textContent = res.user.full_name.charAt(0).toUpperCase();
            }

            const menuName = document.getElementById('avatar-menu-name');
            if (menuName) menuName.textContent = res.user.full_name;

            const bmiEl = document.getElementById('profile-bmi-val');
            if (bmiEl) {
                if (res.user.bmi) {
                    const cat = res.user.bmi_category || 'Normal';
                    bmiEl.textContent = `BMI ${res.user.bmi} · ${cat}`;
                } else {
                    bmiEl.textContent = 'BMI --';
                }
            }
        } catch (err) {
            if (window.UI) window.UI.showToast(err.message || 'Failed to save profile.', 'error');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save Profile Changes';
            }
        }
    };

    // Initial hooks
    if (window.GreetingEngine) window.GreetingEngine.updateGreeting();
    if (window.CycleTracker) window.CycleTracker.render();
});

