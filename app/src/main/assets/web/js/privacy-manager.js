// FemCare Privacy & User Data Controls Manager (Stage 14)

window.PrivacyManager = {
    summaryData: null,

    init: function() {
        this.render();
    },

    fetchSummary: async function() {
        if (!window.ApiClient || !window.ApiClient.getToken()) return null;
        try {
            const res = await window.ApiClient.get('/privacy/summary');
            if (res && res.success) {
                this.summaryData = res;
                return res;
            }
        } catch (e) {
            console.warn('[Privacy] Error fetching summary:', e);
        }
        return null;
    },

    render: async function() {
        const container = document.getElementById('privacy');
        if (!container) return;

        const data = await this.fetchSummary();
        const counts = data ? data.counts : {};
        const prefs = data ? data.preferences : { allow_femiai_health_context: true, telemetry_smoothing: true, push_notifications: true };

        container.innerHTML = `
            <div class="page-header mb-4">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div style="width: 44px; height: 44px; border-radius: 14px; background: rgba(244, 175, 195, 0.25); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; font-size: 20px;">
                        🛡️
                    </div>
                    <div>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: var(--text-main);">Privacy & User Data Controls</h2>
                        <p class="text-sm text-secondary">Authoritative ownership, export, consent preferences, and lifecycle management for your personal health records.</p>
                    </div>
                </div>
            </div>

            <!-- Trust Statement Banner -->
            <div class="card-panel mb-4" style="background: linear-gradient(135deg, rgba(230, 247, 253, 0.4) 0%, rgba(251, 225, 234, 0.3) 100%); border-left: 4px solid var(--pink-primary); padding: 18px 24px; border-radius: 16px;">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
                    <div style="display: flex; align-items: center; gap: 12px; font-size: 13.5px; color: var(--text-main);">
                        <span style="font-size: 22px;">🔒</span>
                        <div>
                            <strong>Authoritative User Ownership:</strong>
                            <span style="color: var(--text-secondary);"> Your health data is strictly isolated to your authenticated account. No biometric telemetry is shared with external third-party advertisers or data brokers.</span>
                        </div>
                    </div>
                    <span class="tag-btn active" style="font-size: 11px; padding: 4px 12px; cursor: default; background: var(--pink-soft); color: var(--pink-deep); border-color: var(--pink-primary);">
                        ✓ Isolated User Storage
                    </span>
                </div>
            </div>

            <!-- Live Health Data Inventory Grid -->
            <div class="card-panel mb-4">
                <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">Your Health Data Inventory</h3>
                <p class="text-sm text-secondary mb-4">Real-time count of records stored under your authenticated account in the database:</p>

                <div class="grid-4" style="gap: 12px;">
                    <div class="metric-box hover-lift" style="background: var(--bg-main); padding: 16px; border-radius: 14px; border: 1px solid var(--border-color); text-align: center;">
                        <span style="font-size: 20px;">⌚</span>
                        <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin: 4px 0;">${(counts.wearable_records || 0).toLocaleString()}</div>
                        <span class="text-xs text-muted" style="font-weight: 600;">Wearable Telemetry Packets</span>
                    </div>

                    <div class="metric-box hover-lift" style="background: var(--bg-main); padding: 16px; border-radius: 14px; border: 1px solid var(--border-color); text-align: center;">
                        <span style="font-size: 20px;">🌸</span>
                        <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin: 4px 0;">${(counts.menstrual_records || 0).toLocaleString()}</div>
                        <span class="text-xs text-muted" style="font-weight: 600;">Menstrual Cycle Records</span>
                    </div>

                    <div class="metric-box hover-lift" style="background: var(--bg-main); padding: 16px; border-radius: 14px; border: 1px solid var(--border-color); text-align: center;">
                        <span style="font-size: 20px;">🩺</span>
                        <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin: 4px 0;">${(counts.symptoms || 0).toLocaleString()}</div>
                        <span class="text-xs text-muted" style="font-weight: 600;">Logged Symptoms</span>
                    </div>

                    <div class="metric-box hover-lift" style="background: var(--bg-main); padding: 16px; border-radius: 14px; border: 1px solid var(--border-color); text-align: center;">
                        <span style="font-size: 20px;">📄</span>
                        <div style="font-size: 20px; font-weight: 800; color: var(--text-main); margin: 4px 0;">${(counts.reports || 0).toLocaleString()}</div>
                        <span class="text-xs text-muted" style="font-weight: 600;">Clinical Health Reports</span>
                    </div>
                </div>
            </div>

            <!-- Two-Col: Consent Preferences & Data Portability -->
            <div class="two-col-layout mb-4">
                <!-- FemiAI Context & Privacy Preferences -->
                <div class="card-panel">
                    <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">FemiAI & Telemetry Permissions</h3>
                    <p class="text-sm text-secondary mb-4">Manage how FemiAI and background engines access your telemetry:</p>

                    <div class="flex-between mb-3" style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color);">
                        <div>
                            <strong style="font-size: 13.5px;">FemiAI Health Context Access</strong>
                            <p class="text-xs text-muted" style="margin: 2px 0 0 0;">Allow FemiAI to reference your recent cycle phase and wearable vitals for tailored guidance.</p>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <label class="switch-small">
                                <input type="checkbox" id="pref-femiai-toggle" ${prefs.allow_femiai_health_context !== false ? 'checked' : ''} onchange="window.PrivacyManager.savePreference('allow_femiai_health_context', this.checked)">
                                <span class="slider-small round"></span>
                            </label>
                        </div>
                    </div>

                    <div class="flex-between mb-3" style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color);">
                        <div>
                            <strong style="font-size: 13.5px;">Telemetry Smoothing Filter</strong>
                            <p class="text-xs text-muted" style="margin: 2px 0 0 0;">Filter raw optical noise and motion artifacts for clearer trend lines.</p>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <label class="switch-small">
                                <input type="checkbox" id="pref-smoothing-toggle" ${prefs.telemetry_smoothing !== false ? 'checked' : ''} onchange="window.PrivacyManager.savePreference('telemetry_smoothing', this.checked)">
                                <span class="slider-small round"></span>
                            </label>
                        </div>
                    </div>

                    <div class="flex-between">
                        <div>
                            <strong style="font-size: 13.5px;">In-App Notifications & Insights</strong>
                            <p class="text-xs text-muted" style="margin: 2px 0 0 0;">Receive proactive notifications for low battery, sync alerts, and baseline updates.</p>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <label class="switch-small">
                                <input type="checkbox" id="pref-notif-toggle" ${prefs.push_notifications !== false ? 'checked' : ''} onchange="window.PrivacyManager.savePreference('push_notifications', this.checked)">
                                <span class="slider-small round"></span>
                            </label>
                        </div>
                    </div>
                </div>

                <!-- Data Export & Portability -->
                <div class="card-panel">
                    <h3 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">Data Portability & Export</h3>
                    <p class="text-sm text-secondary mb-4">Download a complete, machine-readable JSON archive of your entire health history:</p>

                    <div style="padding: 14px; border-radius: 12px; background: var(--bg-main); border: 1px solid var(--border-color); margin-bottom: 16px;">
                        <div style="display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-main); font-weight: 700; margin-bottom: 4px;">
                            <span>📦</span> Export Archive Scope:
                        </div>
                        <p class="text-xs text-secondary" style="margin: 0; line-height: 1.5;">
                            Includes profile, registered devices, wearable telemetry, cycle logs, symptoms, nutrition records, daily check-ins, notifications, and assessment histories. Strictly excludes all passwords and security tokens.
                        </p>
                    </div>

                    <button class="btn btn-primary" onclick="window.PrivacyManager.downloadExport()" id="privacy-export-btn" style="width: 100%; justify-content: center; font-weight: 800; font-size: 13.5px;">
                        ⬇️ Download Complete Data Archive (.JSON)
                    </button>
                </div>
            </div>

            <!-- Danger Zone: Permanent Account Deletion -->
            <div class="card-panel" style="border-left: 4px solid #EF4444; background: rgba(239, 68, 68, 0.03); border-radius: 16px;">
                <div class="flex-between flex-wrap" style="gap: 16px;">
                    <div>
                        <div style="display: flex; align-items: center; gap: 8px; color: #DC2626; font-size: 16px; font-weight: 800; margin-bottom: 4px;">
                            <span>⚠️</span> Danger Zone — Account Deletion
                        </div>
                        <p class="text-sm text-secondary" style="max-width: 600px; margin: 0; line-height: 1.5;">
                            Permanently delete your FemiCare account and all associated health records across all modules. This action is irreversible and requires password re-authentication.
                        </p>
                    </div>

                    <button class="btn btn-sm" onclick="window.PrivacyManager.openDeleteAccountModal()" style="background: #DC2626; color: #FFFFFF; font-weight: 800; border: none; padding: 10px 18px; border-radius: 10px;">
                        Delete Account
                    </button>
                </div>
            </div>

            <!-- Delete Account Modal -->
            <div id="delete-account-modal" class="modal-overlay" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 9999; align-items: center; justify-content: center; backdrop-filter: blur(4px);">
                <div class="modal-card card-panel" style="max-width: 480px; width: 90%; padding: 28px; border-radius: 20px; box-shadow: 0 20px 40px rgba(0,0,0,0.2);">
                    <div style="display: flex; align-items: center; gap: 10px; color: #DC2626; margin-bottom: 12px;">
                        <span style="font-size: 24px;">⚠️</span>
                        <h3 style="font-size: 19px; font-weight: 800; margin: 0;">Permanent Account Deletion</h3>
                    </div>

                    <p class="text-sm text-secondary" style="line-height: 1.5; margin-bottom: 16px;">
                        This action will <strong>permanently purge all data</strong> associated with your account, including wearable telemetry, cycle history, symptoms, clinical reports, and paired band links.
                    </p>

                    <div style="margin-bottom: 14px;">
                        <label class="text-xs text-muted" style="font-weight: 700; display: block; margin-bottom: 4px;">CONFIRM PASSWORD</label>
                        <input type="password" id="delete-account-password" placeholder="Enter your current password" style="width: 100%; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 10px; font-size: 13px; background: var(--bg-main); color: var(--text-main);">
                    </div>

                    <div style="margin-bottom: 20px;">
                        <label class="text-xs text-muted" style="font-weight: 700; display: block; margin-bottom: 4px;">TYPE "DELETE" TO CONFIRM</label>
                        <input type="text" id="delete-account-confirm" placeholder="DELETE" style="width: 100%; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 10px; font-size: 13px; background: var(--bg-main); color: var(--text-main);">
                    </div>

                    <div class="flex-between" style="gap: 12px;">
                        <button class="btn btn-secondary" onclick="window.PrivacyManager.closeDeleteAccountModal()" style="flex: 1; justify-content: center;">
                            Cancel
                        </button>
                        <button class="btn" id="confirm-delete-account-btn" onclick="window.PrivacyManager.submitDeleteAccount()" style="flex: 1; justify-content: center; background: #DC2626; color: #FFFFFF; font-weight: 800;">
                            Permanently Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    savePreference: async function(key, value) {
        try {
            const res = await window.ApiClient.patch('/privacy/preferences', { [key]: value });
            if (res && res.success) {
                if (window.UI) window.UI.showToast('Privacy preference saved.', 'success');
            }
        } catch (e) {
            if (window.UI) window.UI.showToast('Failed to save preference.', 'error');
        }
    },

    downloadExport: async function() {
        const btn = document.getElementById('privacy-export-btn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '⏳ Preparing Complete Archive...';
        }

        try {
            const token = window.ApiClient.getToken();
            const baseUrl = window.API_BASE_URL || '/api';
            const res = await fetch(`${baseUrl}/privacy/export`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error('Export failed');

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const dateStr = new Date().toISOString().split('T')[0];
            a.download = `femicare-data-export-${dateStr}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);

            if (window.UI) window.UI.showToast('Health data archive downloaded.', 'success');
        } catch (e) {
            console.error('[Privacy] Export download error:', e);
            if (window.UI) window.UI.showToast('Unable to export data.', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = '⬇️ Download Complete Data Archive (.JSON)';
            }
        }
    },

    openDeleteAccountModal: function() {
        const modal = document.getElementById('delete-account-modal');
        if (modal) modal.style.display = 'flex';
    },

    closeDeleteAccountModal: function() {
        const modal = document.getElementById('delete-account-modal');
        if (modal) modal.style.display = 'none';
        const pInput = document.getElementById('delete-account-password');
        const cInput = document.getElementById('delete-account-confirm');
        if (pInput) pInput.value = '';
        if (cInput) cInput.value = '';
    },

    submitDeleteAccount: async function() {
        const password = document.getElementById('delete-account-password')?.value;
        const confirmText = document.getElementById('delete-account-confirm')?.value;
        const btn = document.getElementById('confirm-delete-account-btn');

        if (!password) {
            if (window.UI) window.UI.showToast('Password is required.', 'error');
            return;
        }

        if (confirmText !== 'DELETE') {
            if (window.UI) window.UI.showToast('Please type "DELETE" exactly to confirm.', 'error');
            return;
        }

        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Deleting Account...';
        }

        try {
            const res = await window.ApiClient.post('/privacy/delete-account', {
                password: password,
                confirm_text: confirmText
            });

            if (res && res.success) {
                if (window.UI) window.UI.showToast('Account permanently deleted. Logging out...', 'info');
                this.closeDeleteAccountModal();
                setTimeout(() => {
                    if (window.AuthManager) window.AuthManager.logout();
                }, 1500);
            } else {
                if (window.UI) window.UI.showToast(res.error?.message || 'Failed to delete account.', 'error');
            }
        } catch (e) {
            if (window.UI) window.UI.showToast('Account deletion failed. Check password.', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Permanently Delete';
            }
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.PrivacyManager.init();
});
