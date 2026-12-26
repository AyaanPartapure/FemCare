// FemCare — Medication & Supplement Tracker Controller
// js/medication-manager.js

window.MedicationManager = {
    medications: [],

    openModal: function() {
        if (window.UI) window.UI.openModal('modal-add-medication');
    },

    closeModal: function() {
        if (window.UI) window.UI.closeModal('modal-add-medication');
    },

    loadMedications: async function() {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/medications');
            this.medications = res.medications || [];
            this.renderList();
        } catch (e) {
            console.error('[Medications] Load error:', e);
        }
    },

    renderList: function() {
        const container = document.getElementById('medications-list-container');
        if (!container) return;

        if (this.medications.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="padding: 24px; text-align: center;">
                    <p class="text-xs text-muted">No medications or supplements tracked yet.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.medications.map(m => `
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: var(--bg-card); border-radius: 14px; margin-bottom: 8px; border: 1px solid var(--border-color);">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <span style="font-size: 20px;">${m.is_supplement ? '💊' : '💉'}</span>
                    <div>
                        <strong style="font-size: 13.5px; color: var(--text-main);">${m.medication_name}</strong>
                        <span class="text-xs text-muted block">${m.dosage || 'No dosage specified'} · ${m.frequency} · ${m.time_of_day}</span>
                    </div>
                </div>
                <button class="btn btn-secondary btn-sm" style="padding: 4px 10px; font-size: 11px;" onclick="window.MedicationManager.deleteMedication(${m.id})">Delete</button>
            </div>
        `).join('');
    },

    submitMedication: async function(e) {
        if (e) e.preventDefault();
        if (!window.ApiClient) return;

        const name = document.getElementById('med-name')?.value || '';
        const dosage = document.getElementById('med-dosage')?.value || '';
        const freq = document.getElementById('med-freq')?.value || 'Daily';
        const timeOfDay = document.getElementById('med-time')?.value || 'Morning';
        const isSupplement = document.getElementById('med-type')?.value === 'supplement';

        if (!name) {
            if (window.UI) window.UI.showToast('Please enter a medication or supplement name.', 'warning');
            return;
        }

        try {
            await window.ApiClient.post('/medications', {
                medication_name: name,
                dosage: dosage,
                frequency: freq,
                time_of_day: timeOfDay,
                is_supplement: isSupplement,
                reminder_enabled: True
            });

            this.closeModal();
            if (window.UI) window.UI.showToast(`${name} added to your health profile!`, 'success');
            await this.loadMedications();
        } catch (err) {
            console.error('[Medications] Submit error:', err);
            if (window.UI) window.UI.showToast('Failed to save medication entry.', 'error');
        }
    },

    deleteMedication: async function(medId) {
        if (!window.ApiClient) return;
        try {
            await window.ApiClient.delete(`/medications/${medId}`);
            if (window.UI) window.UI.showToast('Medication entry removed.', 'info');
            await this.loadMedications();
        } catch (err) {
            console.error('[Medications] Delete error:', err);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.MedicationManager.loadMedications();
});
