// Central FemiAI Action Router (FemCare Unified Action Execution Pipeline)

window.FemiAIActionRouter = {
    handleAction: async function (actionType, payload = {}, label = '') {
        console.log(`[FemiAI Action Router] Executing: ${actionType}`, payload);

        try {
            switch (actionType) {
                case 'OPEN_TRENDS':
                    this.openTrends(payload.metric || 'sleep', payload.range || '7D');
                    break;

                case 'ADD_WATER':
                    await this.addWater(payload.amount_ml || 250);
                    break;

                case 'START_WELLNESS_SESSION':
                    this.startWellnessSession(payload.content_id || 'breath-calm-5m', payload.session_type);
                    break;

                case 'LOG_SYMPTOM':
                    await this.logSymptom(payload.symptom_name || 'General Discomfort', payload.severity || 'Moderate');
                    break;

                case 'GENERATE_DOCTOR_SUMMARY':
                    if (window.AIAssistantManager) window.AIAssistantManager.generateDoctorSummary();
                    break;

                case 'START_CHECKIN':
                    if (window.AIAssistantManager) window.AIAssistantManager.sendQuickPrompt('Start guided daily health check-in flow');
                    break;

                case 'CONSULT_DOCTOR':
                    this.openRoute('help');
                    if (window.UI) window.UI.showToast('Redirected to Health Advisory & Urgent Care Guidance', 'warning');
                    break;

                case 'OPEN_CYCLE':
                case 'OPEN_SYMPTOMS':
                case 'OPEN_NUTRITION':
                case 'OPEN_REPORTS':
                case 'OPEN_ALERTS':
                case 'OPEN_LIFE_STAGE':
                case 'OPEN_PCOS':
                case 'OPEN_THYROID':
                case 'OPEN_EARLY_PUBERTY':
                case 'OPEN_PROFILE':
                case 'OPEN_ROUTE':
                    this.openRoute(payload.target || actionType.replace('OPEN_', '').replace('_', '-').toLowerCase());
                    break;

                case 'SYNC_BAND':
                    await this.syncBand();
                    break;

                case 'SEND_PROMPT':
                    if (window.AIAssistantManager) window.AIAssistantManager.sendQuickPrompt(payload.prompt || label);
                    break;

                case 'CANCEL':
                    if (window.UI) window.UI.showToast('Action cancelled', 'info');
                    break;

                default:
                    console.warn(`[FemiAI Action Router] Fallback execution for: ${actionType}`);
                    if (payload.target) this.openRoute(payload.target);
                    else if (payload.prompt) this.handleAction('SEND_PROMPT', payload, label);
            }
        } catch (err) {
            console.error('[FemiAI Action Router Error]:', err);
            if (window.UI) window.UI.showToast('I couldn\'t complete that action. Please try again.', 'error');
        }
    },

    openTrends: function (metric, range) {
        if (window.AIAssistantManager && window.AIAssistantManager.isExpanded) {
            window.AIAssistantManager.toggleExpand();
        }

        if (window.UI) {
            window.UI.navigateTo('health-trends');
        }

        setTimeout(() => {
            if (window.HealthTrendsManager) {
                window.HealthTrendsManager.selectMetric(metric);
                if (range) window.HealthTrendsManager.selectTimeRange(range);
            }
            
            const card = document.querySelector('.trends-main-chart-card') || document.getElementById('health-trends');
            if (card) {
                card.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 100);

        const metricNames = { sleep: 'Sleep', heart_rate: 'Heart Rate', stress: 'Stress (GSR)', hrv: 'HRV', temperature: 'Temperature', weight: 'Weight', activity: 'Activity', cycle_length: 'Cycle Length' };
        if (window.UI) window.UI.showToast(`Opening ${metricNames[metric] || metric} trend graph...`, 'info');
    },

    addWater: async function (amountMl) {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.post('/nutrition/water', { amount_ml: amountMl });
            const totalMl = res ? res.total_water_ml : amountMl;
            const totalL = (totalMl / 1000).toFixed(2);

            const msg = `+${amountMl} ml added! Your total today is now ${totalL} L.`;
            if (window.UI) window.UI.showToast(msg, 'success');

            document.dispatchEvent(new CustomEvent('femcare:dataUpdated', { detail: { type: 'nutrition', water_ml: totalMl } }));

            if (window.NutritionTracker && window.NutritionTracker.fetchTodayData) {
                window.NutritionTracker.fetchTodayData();
            }

            if (window.AIAssistantManager && window.AIAssistantManager.isOpen) {
                window.AIAssistantManager.appendMessage('bot', `Added **+${amountMl} ml** water. Total today: **${totalL} L**.`);
            }
        } catch (e) {
            console.error('[FemiAI Water Add Error]:', e);
            if (window.UI) window.UI.showToast('Could not add water log. Please try again.', 'error');
        }
    },

    startWellnessSession: function (contentId, sessionType) {
        if (window.AIAssistantManager && window.AIAssistantManager.isOpen) {
            window.AIAssistantManager.toggleDrawer();
        }

        if (window.WellnessManager) {
            window.WellnessManager.startSession(contentId || 'breath-calm-5m');
            if (window.UI) window.UI.showToast('Wellness session started.', 'success');
        }
    },

    logSymptom: async function (symptomName, severity) {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.post('/ai/chat/execute-action', {
                action_type: 'LOG_SYMPTOM',
                params: { symptom_name: symptomName, severity: severity }
            });

            if (res && res.message) {
                if (window.UI) window.UI.showToast(res.message, 'success');
                
                document.dispatchEvent(new CustomEvent('femcare:dataUpdated', { detail: { type: 'symptoms' } }));

                if (window.SymptomsManager && window.SymptomsManager.render) {
                    window.SymptomsManager.render();
                }
            }
        } catch (e) {
            console.error('[FemiAI Symptom Log Error]:', e);
            if (window.UI) window.UI.showToast('Could not log symptom. Please try again.', 'error');
        }
    },

    openRoute: function (targetRoute) {
        const routeMap = {
            'cycle': 'menstrual',
            'symptom': 'symptoms',
            'report': 'reports',
            'alert': 'alerts',
            'trend': 'health-trends',
            'trends': 'health-trends'
        };
        const actualTarget = routeMap[targetRoute] || targetRoute;

        if (window.UI) {
            window.UI.navigateTo(actualTarget);
            window.UI.showToast(`Opened ${actualTarget.replace('-', ' ').toUpperCase()}`, 'info');
        }
    },

    syncBand: async function () {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.post('/device/sync', {});
            if (window.UI) window.UI.showToast('FemCare Band synchronized successfully!', 'success');
            
            document.dispatchEvent(new CustomEvent('femcare:dataUpdated', { detail: { type: 'device', mode: 'LIVE', deviceStatus: 'CONNECTED' } }));
            
            if (window.AIAssistantManager) window.AIAssistantManager.loadContext();
        } catch (e) {
            if (window.UI) window.UI.showToast('Could not sync band. Check Bluetooth connection.', 'error');
        }
    }
};
