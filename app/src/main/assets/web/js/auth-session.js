// FemCare Secure Authentication & Session Controller

window.AuthManager = {
    currentUser: null,
    currentStep: 'login', // 'login', 'register', 'forgot', 'reset'
    authState: 'initializing', // 'initializing', 'authenticated', 'unauthenticated', 'temporarily_unavailable'
    initPromise: null,
    sessionExpiredHandled: false,
    sessionGenerationId: 1,
    isLoggingIn: false,
    isRegistering: false,

    getAuthState: function() {
        return this.authState;
    },

    setAuthState: function(state) {
        if (this.authState === state) return;
        console.log(`[AuthManager] Transitioning state: ${this.authState} -> ${state}`);
        this.authState = state;
        document.dispatchEvent(new CustomEvent('femcare:authStateChanged', {
            detail: { state: this.authState, user: this.currentUser }
        }));
    },

    getSessionGeneration: function() {
        return this.sessionGenerationId || 1;
    },

    isSessionCurrent: function(genId) {
        return genId === (this.sessionGenerationId || 1);
    },

    init: function() {
        if (!this.initPromise) {
            this.initPromise = this._doInit();
        }
        return this.initPromise;
    },

    _doInit: async function() {
        this.bindPasswordStrengthMeter();
        const token = window.ApiClient ? window.ApiClient.getToken() : null;

        if (!token) {
            this.currentUser = null;
            this.setAuthState('unauthenticated');
            this.showAuthView('login');
            return null;
        }

        try {
            const data = await window.ApiClient.get('/auth/me');
            if (data && data.user) {
                this.currentUser = data.user;
                this.updateUserUI(data.user);
                this.setAuthState('authenticated');
                this.hideAuthView();
                this.activateAuthenticatedModules();
                return data.user;
            } else {
                if (window.ApiClient) window.ApiClient.setToken(null);
                this.currentUser = null;
                this.setAuthState('unauthenticated');
                this.showAuthView('login');
                return null;
            }
        } catch (err) {
            const isConfirmedAuthFailure = err && (err.status === 401 || err.isAuthError || err.code === 'UNAUTHORIZED');

            if (isConfirmedAuthFailure) {
                console.warn('[Auth] Confirmed session invalid/expired (401). Clearing token.');
                if (window.ApiClient) window.ApiClient.setToken(null);
                this.currentUser = null;
                this.setAuthState('unauthenticated');
                this.showAuthView('login');
                return null;
            } else {
                console.warn('[Auth] Transient network/server error during session verification.', err.message);
                this.currentUser = null;
                this.setAuthState('unauthenticated');
                this.showAuthView('login');
                return null;
            }
        }
    },

    showAuthView: function(step = 'login') {
        const overlay = document.getElementById('auth-overlay');
        const appContainer = document.querySelector('.app-container');

        if (overlay) {
            overlay.classList.remove('hidden');
            overlay.style.display = 'flex';
        }
        if (appContainer) appContainer.style.display = 'none';

        this.switchStep(step);
    },

    hideAuthView: function() {
        const overlay = document.getElementById('auth-overlay');
        const appContainer = document.querySelector('.app-container');

        if (overlay) {
            overlay.classList.add('hidden');
        }
        if (appContainer) appContainer.style.display = 'flex';
    },

    switchStep: function(step) {
        this.currentStep = step;
        document.querySelectorAll('.auth-view-step').forEach(el => el.classList.remove('active'));

        const targetEl = document.getElementById(`auth-step-${step}`);
        if (targetEl) targetEl.classList.add('active');

        // Clear previous error and success messages
        this.clearMessages();
    },

    clearMessages: function() {
        document.querySelectorAll('.auth-error-banner, .auth-success-banner').forEach(el => el.remove());
    },

    showError: function(formId, message) {
        this.clearMessages();
        const form = document.getElementById(formId);
        if (!form) return;

        const banner = document.createElement('div');
        banner.className = 'auth-error-banner';
        banner.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            <span>${message}</span>
        `;
        form.prepend(banner);

        form.classList.remove('auth-shake');
        void form.offsetWidth; // Trigger reflow for clean single shake
        form.classList.add('auth-shake');
    },

    showSuccess: function(formId, message) {
        this.clearMessages();
        const form = document.getElementById(formId);
        if (!form) return;

        const banner = document.createElement('div');
        banner.className = 'auth-success-banner';
        banner.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>${message}</span>
        `;
        form.prepend(banner);
    },

    updateUserUI: function(user) {
        if (!user) return;
        
        const avatarEl = document.querySelector('.user-avatar');
        if (avatarEl && user.full_name) {
            avatarEl.textContent = user.full_name.charAt(0).toUpperCase();
        }

        const menuName = document.getElementById('avatar-menu-name');
        if (menuName) menuName.textContent = user.full_name || 'FemCare Member';

        const menuEmail = document.getElementById('avatar-menu-email');
        if (menuEmail) menuEmail.textContent = user.email || '';

        const nameInput = document.getElementById('profile-name-input');
        if (nameInput) nameInput.value = user.full_name || '';

        const dobInput = document.getElementById('profile-dob-input');
        if (dobInput && user.date_of_birth) dobInput.value = user.date_of_birth;

        const heightInput = document.getElementById('profile-height-input');
        if (heightInput && user.height) heightInput.value = user.height;

        const weightInput = document.getElementById('profile-weight-input');
        if (weightInput && user.weight) weightInput.value = user.weight;

        const stageSelect = document.getElementById('profile-lifestage-select');
        if (stageSelect && user.life_stage) stageSelect.value = user.life_stage;

        const emailDisplay = document.getElementById('profile-email-display');
        if (emailDisplay) emailDisplay.textContent = user.email || '';

        const nameDisplay = document.getElementById('profile-name-display');
        if (nameDisplay) nameDisplay.textContent = user.full_name || 'FemCare Member';

        // Calculate and update BMI
        if (user.height && user.weight) {
            const hM = user.height / 100;
            const bmi = (user.weight / (hM * hM)).toFixed(1);
            const bmiEl = document.getElementById('profile-bmi-val');
            if (bmiEl) bmiEl.textContent = `BMI ${bmi} · Normal`;
        }

        // Show/hide admin entry point in avatar menu
        const adminBtn = document.getElementById('avatar-admin-btn');
        if (adminBtn) {
            adminBtn.style.display = (user.role === 'admin' || user.is_admin) ? 'flex' : 'none';
        }

        if (window.GreetingEngine && typeof window.GreetingEngine.updateGreeting === 'function') {
            window.GreetingEngine.updateGreeting();
        }
    },

    fillDemoCredentials: function(role = 'user') {
        if (role === 'user') {
            this.handleDemoLogin();
        } else {
            this.switchStep('login');
            const emailInput = document.getElementById('login-email');
            const passInput = document.getElementById('login-password');
            if (emailInput) emailInput.value = 'admin@femcare.local';
            if (passInput) passInput.value = 'Admin123!';
            this.showSuccess('login-form', 'Pre-filled System Administrator credentials. Click Sign In Securely.');
            const submitBtn = document.getElementById('login-submit-btn');
            if (submitBtn) submitBtn.focus();
        }
    },

    handleDemoLogin: async function() {
        if (this.isLoggingIn) return;
        this.isLoggingIn = true;
        this.clearMessages();

        const demoBtn = document.getElementById('demo-user-login-btn');
        if (demoBtn) {
            demoBtn.disabled = true;
            demoBtn.innerHTML = `
                <svg class="spinner-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="10"></circle></svg>
                <span>Connecting Demo...</span>
            `;
        }

        try {
            const res = await window.ApiClient.post('/auth/demo-login', {});
            window.ApiClient.setToken(res.token);
            this.sessionGenerationId = (this.sessionGenerationId || 1) + 1;
            this.sessionExpiredHandled = false;
            this.currentUser = res.user;
            this.updateUserUI(res.user);
            this.setAuthState('authenticated');

            this.hideAuthView();
            this.activateAuthenticatedModules();

            if (window.navigateToRoute) {
                window.navigateToRoute('dashboard', true);
            }

            if (window.UI) window.UI.showToast(`Signed in securely as Demo User (${res.user.full_name || 'Maya'}).`, 'success');
        } catch (err) {
            const msg = (err && err.message) ? err.message : 'Could not initialize demo account. Please try standard login.';
            this.showError('login-form', msg);
        } finally {
            this.isLoggingIn = false;
            if (demoBtn) {
                demoBtn.disabled = false;
                demoBtn.innerHTML = `<span>Demo User (Maya)</span>`;
            }
        }
    },

    handleLogin: async function(e) {
        if (e) e.preventDefault();
        if (this.isLoggingIn) return;

        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        const rememberCheck = document.getElementById('login-remember');
        const submitBtn = document.getElementById('login-submit-btn');

        const email = emailInput ? emailInput.value.trim() : '';
        const password = passwordInput ? passwordInput.value : '';
        const rememberMe = rememberCheck ? rememberCheck.checked : true;

        if (!email || !password) {
            this.showError('login-form', 'Please enter both your email address and password.');
            return;
        }

        this.isLoggingIn = true;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = `
                <svg class="spinner-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="10"></circle></svg>
                <span>Authenticating...</span>
            `;
        }

        try {
            const res = await window.ApiClient.post('/auth/login', {
                email,
                password,
                remember_me: rememberMe
            });

            window.ApiClient.setToken(res.token);

            this.sessionGenerationId = (this.sessionGenerationId || 1) + 1;
            this.sessionExpiredHandled = false;
            this.currentUser = res.user;
            this.updateUserUI(res.user);
            this.setAuthState('authenticated');

            this.hideAuthView();
            this.activateAuthenticatedModules();

            if (window.navigateToRoute) {
                window.navigateToRoute('dashboard', true);
            }

            if (window.UI) window.UI.showToast(`Signed in securely as ${res.user.full_name || 'Member'}.`, 'success');

        } catch (err) {
            let displayMsg = 'Invalid email or password. Please verify your credentials.';
            if (err && err.isNetworkError) {
                displayMsg = 'Network connection unavailable. Please check that the server is running.';
            } else if (err && err.message) {
                displayMsg = err.message;
            }
            this.showError('login-form', displayMsg);
        } finally {
            this.isLoggingIn = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = `<span>Sign In Securely</span>`;
            }
        }
    },

    handleRegister: async function(e) {
        if (e) e.preventDefault();
        if (this.isRegistering) return;

        const nameInput = document.getElementById('reg-name');
        const emailInput = document.getElementById('reg-email');
        const genderInput = document.getElementById('reg-gender');
        const stageInput = document.getElementById('reg-lifestage');
        const dobInput = document.getElementById('reg-dob');
        const goalsInput = document.getElementById('reg-health-goals');
        const passInput = document.getElementById('reg-password');
        const confirmInput = document.getElementById('reg-confirm-password');
        const termsCheck = document.getElementById('reg-terms');
        const submitBtn = document.getElementById('reg-submit-btn');

        const fullName = nameInput ? nameInput.value.trim() : '';
        const email = emailInput ? emailInput.value.trim() : '';
        const gender = genderInput ? genderInput.value : 'Female';
        const lifeStage = stageInput ? stageInput.value : 'Menstrual / Reproductive Years';
        const dob = dobInput ? dobInput.value : '1995-06-15';
        const healthGoals = goalsInput ? goalsInput.value : 'Cycle tracking & hormonal rhythm';
        const password = passInput ? passInput.value : '';
        const confirmPassword = confirmInput ? confirmInput.value : '';

        if (!fullName || !email || !password) {
            this.showError('register-form', 'Please fill in your name, email, and password.');
            return;
        }

        if (password.length < 8) {
            this.showError('register-form', 'Password must be at least 8 characters long.');
            return;
        }

        if (password !== confirmPassword) {
            this.showError('register-form', 'Passwords do not match. Please re-enter.');
            return;
        }

        if (termsCheck && !termsCheck.checked) {
            this.showError('register-form', 'Please agree to the privacy terms to create an account.');
            return;
        }

        this.isRegistering = true;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = `
                <svg class="spinner-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="10"></circle></svg>
                <span>Creating Account...</span>
            `;
        }

        try {
            const res = await window.ApiClient.post('/auth/register', {
                full_name: fullName,
                name: fullName,
                email: email,
                password: password,
                confirm_password: confirmPassword,
                gender: gender,
                date_of_birth: dob,
                dob: dob,
                life_stage: lifeStage,
                health_goals: healthGoals,
                health_preferences: {
                    theme: 'system',
                    units: 'metric',
                    notifications: true,
                    focus: healthGoals
                }
            });

            window.ApiClient.setToken(res.token);

            this.sessionGenerationId = (this.sessionGenerationId || 1) + 1;
            this.sessionExpiredHandled = false;
            this.currentUser = res.user;
            this.updateUserUI(res.user);
            this.setAuthState('authenticated');

            this.hideAuthView();
            this.activateAuthenticatedModules();

            if (window.navigateToRoute) {
                window.navigateToRoute('dashboard', true);
            }

            if (window.UI) window.UI.showToast(`Welcome to FemCare, ${res.user.full_name || 'Member'}!`, 'success');

        } catch (err) {
            const displayMsg = (err && err.isNetworkError)
                ? 'Network connection unavailable. Please check your internet connection and try again.'
                : (err.message || 'Registration failed. Email may already be registered.');
            this.showError('register-form', displayMsg);
        } finally {
            this.isRegistering = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = `<span>Create Secure Account</span>`;
            }
        }
    },

    handleForgotPassword: async function(e) {
        if (e) e.preventDefault();
        const emailInput = document.getElementById('forgot-email');
        const submitBtn = document.getElementById('forgot-submit-btn');

        const email = emailInput ? emailInput.value.trim() : '';

        if (!email) {
            this.showError('forgot-form', 'Please enter your account email.');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Sending Instructions...</span>`;

        try {
            const res = await window.ApiClient.post('/auth/forgot-password', { email });
            this.showSuccess('forgot-form', 'Password reset instructions have been generated.');

            if (res.dev_reset_token) {
                const tokenInput = document.getElementById('reset-token');
                if (tokenInput) tokenInput.value = res.dev_reset_token;
                
                setTimeout(() => {
                    this.switchStep('reset');
                    if (window.UI) window.UI.showToast('Reset token verified. Set your new password.', 'info');
                }, 800);
            }
        } catch (err) {
            this.showError('forgot-form', err.message || 'Could not process password reset request.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<span>Send Reset Instructions</span>`;
        }
    },

    handleResetPassword: async function(e) {
        if (e) e.preventDefault();
        const tokenInput = document.getElementById('reset-token');
        const passInput = document.getElementById('reset-password');
        const confirmInput = document.getElementById('reset-confirm-password');
        const submitBtn = document.getElementById('reset-submit-btn');

        const token = tokenInput ? tokenInput.value.trim() : '';
        const password = passInput ? passInput.value : '';
        const confirmPassword = confirmInput ? confirmInput.value : '';

        if (!token || !password) {
            this.showError('reset-form', 'Please provide token and new password.');
            return;
        }

        if (password.length < 8) {
            this.showError('reset-form', 'Password must be at least 8 characters.');
            return;
        }

        if (password !== confirmPassword) {
            this.showError('reset-form', 'Passwords do not match.');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Updating Password...</span>`;

        try {
            await window.ApiClient.post('/auth/reset-password', {
                token,
                new_password: password,
                confirm_password: confirmPassword
            });

            this.showSuccess('reset-form', 'Password updated successfully! Please sign in.');
            setTimeout(() => {
                this.switchStep('login');
                const loginEmail = document.getElementById('login-email');
                if (loginEmail) loginEmail.focus();
            }, 800);

        } catch (err) {
            this.showError('reset-form', err.message || 'Invalid or expired reset token.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<span>Update Password & Sign In</span>`;
        }
    },

    logout: async function() {
        try {
            await window.ApiClient.post('/auth/logout', {});
        } catch (e) {}

        this.sessionGenerationId = (this.sessionGenerationId || 1) + 1;
        this.sessionExpiredHandled = false;
        if (window.ApiClient) window.ApiClient.setToken(null);
        this.currentUser = null;

        if (window.DataEngine) {
            window.DataEngine.state.liveData = null;
            window.DataEngine.state.history = [];
            window.DataEngine.state.deviceStatus = 'DISCONNECTED';
            window.DataEngine.state.buffers = { hr: [], spo2: [], hrv: [], gsr: [], temp: [] };
        }

        this.setAuthState('unauthenticated');

        // Clear user-scoped menu displays
        const menuName = document.getElementById('avatar-menu-name');
        if (menuName) menuName.textContent = 'FemCare Member';
        const menuEmail = document.getElementById('avatar-menu-email');
        if (menuEmail) menuEmail.textContent = '';
        const nameDisplay = document.getElementById('profile-name-display');
        if (nameDisplay) nameDisplay.textContent = 'FemCare Member';
        const emailDisplay = document.getElementById('profile-email-display');
        if (emailDisplay) emailDisplay.textContent = '';
        const avatarEl = document.querySelector('.user-avatar');
        if (avatarEl) avatarEl.textContent = 'F';

        const overlay = document.getElementById('auth-overlay');
        const appContainer = document.querySelector('.app-container');

        if (appContainer) appContainer.style.display = 'none';
        if (overlay) {
            overlay.classList.remove('hidden');
            this.switchStep('login');
        }

        if (window.UI) window.UI.showToast('Logged out securely.', 'info');
    },

    handleSessionExpired: function() {
        if (this.sessionExpiredHandled || this.authState === 'unauthenticated') {
            if (window.ApiClient) window.ApiClient.setToken(null);
            this.currentUser = null;
            this.setAuthState('unauthenticated');
            this.showAuthView('login');
            return;
        }

        this.sessionExpiredHandled = true;
        this.sessionGenerationId = (this.sessionGenerationId || 1) + 1;
        if (window.ApiClient) window.ApiClient.setToken(null);
        this.currentUser = null;
        this.setAuthState('unauthenticated');
        this.showAuthView('login');

        if (window.UI) window.UI.showToast('Session expired. Please log in again.', 'warning');
    },

    togglePasswordVisibility: function(inputId, btn) {
        const input = document.getElementById(inputId);
        if (!input) return;

        if (input.type === 'password') {
            input.type = 'text';
            btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
        } else {
            input.type = 'password';
            btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
        }
    },

    bindPasswordStrengthMeter: function() {
        const passInput = document.getElementById('reg-password');
        const fillEl = document.getElementById('pass-strength-fill');
        const labelEl = document.getElementById('pass-strength-label');

        if (!passInput || !fillEl || !labelEl) return;

        passInput.addEventListener('input', () => {
            const val = passInput.value;
            let score = 0;

            if (val.length >= 8) score++;
            if (/[A-Z]/.test(val)) score++;
            if (/[0-9]/.test(val)) score++;
            if (/[^A-Za-z0-9]/.test(val)) score++;

            if (val.length === 0) {
                fillEl.style.width = '0%';
                labelEl.textContent = 'Password strength';
                return;
            }

            if (score <= 1) {
                fillEl.style.width = '25%';
                fillEl.style.background = '#EF4444';
                labelEl.textContent = 'Weak';
            } else if (score === 2) {
                fillEl.style.width = '50%';
                fillEl.style.background = '#F59E0B';
                labelEl.textContent = 'Fair';
            } else if (score === 3) {
                fillEl.style.width = '75%';
                fillEl.style.background = '#3B82F6';
                labelEl.textContent = 'Good';
            } else {
                fillEl.style.width = '100%';
                fillEl.style.background = '#10B981';
                labelEl.textContent = 'Strong password';
            }
        });
    },

    activateAuthenticatedModules: function() {
        console.log('[Auth] Activating authenticated application modules...');
        if (window.GreetingEngine && typeof window.GreetingEngine.init === 'function') window.GreetingEngine.init();
        if (window.CycleTracker && typeof window.CycleTracker.init === 'function') window.CycleTracker.init();
        if (window.FemCareState && typeof window.FemCareState.init === 'function') window.FemCareState.init();
        if (window.DataEngine && typeof window.DataEngine.init === 'function') window.DataEngine.init();
        if (window.NotificationsManager && typeof window.NotificationsManager.init === 'function') window.NotificationsManager.init();
        if (window.AdminDashboardManager && typeof window.AdminDashboardManager.init === 'function') window.AdminDashboardManager.init();
    }
};
