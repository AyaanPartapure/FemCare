// FemCare — Smart Daily Check-In Frontend Controller
// js/daily-checkin-manager.js

window.DailyCheckInManager = {
    todayData: null,

    openModal: function() {
        if (window.UI) window.UI.openModal('modal-daily-checkin');
    },

    closeModal: function() {
        if (window.UI) window.UI.closeModal('modal-daily-checkin');
    },

    loadToday: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/checkin/today');
            if (res && res.checkin) {
                this.todayData = res.checkin;
                this.updateUI(res.checkin);
            }
        } catch (e) {
            console.error('[DailyCheckIn] Load error:', e);
        }
    },

    updateUI: function(c) {
        if (!c) return;
        const statusEl = document.getElementById('dash-checkin-status-text');
        if (statusEl) {
            statusEl.textContent = `Completed today (${c.checkin_date}) · Energy: ${c.energy_level.toUpperCase()} · Mood: ${c.mood.toUpperCase()}`;
        }
    },

    submitCheckIn: async function(e) {
        if (e) e.preventDefault();
        if (!window.ApiClient) return;

        const energy = document.getElementById('chk-energy')?.value || 'normal';
        const mood = document.getElementById('chk-mood')?.value || 'average';
        const sleep = document.getElementById('chk-sleep')?.value || 'average';
        const symptoms = document.getElementById('chk-symptoms')?.value === 'yes';
        const stress = document.getElementById('chk-stress')?.value || 'medium';
        const notes = document.getElementById('chk-notes')?.value || '';

        try {
            const res = await window.ApiClient.post('/checkin/log', {
                energy_level: energy,
                mood: mood,
                sleep_quality: sleep,
                symptoms_today: symptoms,
                stress_level: stress,
                notes: notes
            });

            this.closeModal();
            if (window.UI) window.UI.showToast('Daily check-in completed in 30 seconds! ✨', 'success');
            await this.loadToday();
            if (window.FemCareDataEngine) window.FemCareDataEngine.loadAll();
        } catch (err) {
            console.error('[DailyCheckIn] Submit error:', err);
            if (window.UI) window.UI.showToast('Failed to save check-in.', 'error');
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.DailyCheckInManager.loadToday();
});
