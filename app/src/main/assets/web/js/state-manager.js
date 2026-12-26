// Central State Manager with Full Backend Integration
// Single Source of Truth for Persisted Health State synced with Flask REST API

window.FemCareState = {
    data: {
        profile: {
            name: "FemCare Member",
            email: "",
            dob: "1995-06-15",
            height: 165,
            weight: 58.5,
            bmi: 21.5,
            lifeStage: "Menstrual / Reproductive Years",
            goals: "Optimize autonomic recovery & track cycle"
        },
        device: {
            connected: false,
            battery: null,
            status: "DISCONNECTED",
            lastSync: null
        },

        settings: {
            theme: "light",
            notifications: true,
            units: "metric",
            demoMode: "Normal"
        },
        cycles: [],
        symptoms: [],
        nutrition: {
            total_water_ml: 0,
            water_goal_ml: 2500,
            total_calories: 0,
            meals: []
        },
        daily_checkin: null,
        medications: [],
        wellnessSessions: [],
        notifications: [],
        reports: []
    },

    init: async function() {
        await this.syncFromBackend();
    },

    syncFromBackend: async function() {
        if (!window.ApiClient || !window.ApiClient.getToken()) return;
        try {
            // 1. Try single-request Dashboard Summary
            const summaryRes = await window.ApiClient.get('/dashboard/summary').catch(() => null);
            if (summaryRes && summaryRes.profile) {
                this.data.profile = {
                    name: summaryRes.profile.full_name || 'Member',
                    email: summaryRes.profile.email || '',
                    dob: summaryRes.profile.date_of_birth || '',
                    height: summaryRes.profile.height || 165,
                    weight: summaryRes.profile.weight || 58.5,
                    bmi: summaryRes.profile.bmi || 21.5,
                    lifeStage: summaryRes.profile.life_stage || 'Menstrual / Reproductive Years',
                    goals: summaryRes.profile.health_goals || ''
                };
                if (summaryRes.device) {
                    this.data.device = {
                        connected: summaryRes.device.connected,
                        battery: summaryRes.device.battery,
                        status: summaryRes.device.status,
                        lastSync: summaryRes.device.last_sync
                    };
                }
                if (summaryRes.nutrition) {
                    this.data.nutrition.total_water_ml = summaryRes.nutrition.water_ml || 0;
                    this.data.nutrition.total_calories = summaryRes.nutrition.total_calories || 0;
                    this.data.nutrition.water_goal_ml = summaryRes.nutrition.water_goal_ml || 2500;
                }
                if (summaryRes.daily_checkin) {
                    this.data.daily_checkin = summaryRes.daily_checkin;
                }
            } else {
                // Fallback to separate endpoints
                const profRes = await window.ApiClient.get('/users/me').catch(() => null);
                if (profRes && profRes.user) {
                    this.data.profile = {
                        name: profRes.user.full_name,
                        email: profRes.user.email,
                        dob: profRes.user.date_of_birth,
                        height: profRes.user.height,
                        weight: profRes.user.weight,
                        bmi: profRes.user.bmi,
                        lifeStage: profRes.user.life_stage,
                        goals: profRes.user.health_goals
                    };
                }

                const devRes = await window.ApiClient.get('/device/status').catch(() => null);
                if (devRes && devRes.device) {
                    this.data.device = {
                        connected: (devRes.device.connection_status === 'CONNECTED'),
                        battery: devRes.device.battery,
                        status: devRes.device.connection_status,
                        lastSync: devRes.device.last_sync
                    };
                }
            }

            // 2. Fetch Cycles
            const cycRes = await window.ApiClient.get('/cycles').catch(() => null);
            if (cycRes && cycRes.cycles) {
                this.data.cycles = cycRes.cycles;
            }

            // 3. Fetch Symptoms
            const symRes = await window.ApiClient.get('/symptoms').catch(() => null);
            if (symRes && symRes.symptoms) {
                this.data.symptoms = symRes.symptoms;
            }

            // 4. Fetch Nutrition Meals
            const nutRes = await window.ApiClient.get('/nutrition/today').catch(() => null);
            if (nutRes) {
                this.data.nutrition.meals = nutRes.meals || [];
                this.data.nutrition.total_water_ml = nutRes.total_water_ml || this.data.nutrition.total_water_ml;
                this.data.nutrition.total_calories = nutRes.total_calories || this.data.nutrition.total_calories;
            }

            // 5. Fetch Daily Checkin
            const chkRes = await window.ApiClient.get('/checkin/today').catch(() => null);
            if (chkRes && chkRes.checkin) {
                this.data.daily_checkin = chkRes.checkin;
            }

            // 6. Fetch Medications
            const medRes = await window.ApiClient.get('/medications').catch(() => null);
            if (medRes && medRes.medications) {
                this.data.medications = medRes.medications;
            }

            // 7. Fetch Notifications
            const notifRes = await window.ApiClient.get('/notifications').catch(() => null);
            if (notifRes && notifRes.notifications) {
                this.data.notifications = notifRes.notifications;
            }

            document.dispatchEvent(new CustomEvent('femcare:stateSynced', { detail: this.data }));
        } catch (e) {
            console.warn('[State Manager] Backend sync warning:', e);
        }
    },

    get: function(key) {
        return this.data[key];
    },

    update: function(key, value) {
        this.data[key] = value;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.FemCareState.init();
});

