// FemCare Health Alerts & Attention Items Manager (REST API Integrated)

window.HealthAlertsManager = {
    activeFilter: 'ALL',

    init: function() {
        this.render();
    },

    fetchAlerts: async function() {
        if (!window.ApiClient) return [];
        try {
            const params = {};
            if (this.activeFilter !== 'ALL') {
                if (this.activeFilter === 'ACTIVE') params.status = 'Active';
                else if (this.activeFilter === 'RESOLVED') params.status = 'Resolved';
                else params.severity = this.activeFilter;
            }
            const res = await window.ApiClient.get('/alerts', params);
            return res.alerts || [];
        } catch (e) {
            console.warn('[Alerts] Error fetching:', e);
            return [];
        }
    },

    render: async function() {
        const container = document.getElementById('alerts');
        if (!container) return;

        const alerts = await this.fetchAlerts();

        let html = `
            <div class="page-header mb-4 flex-between" style="align-items: flex-start;">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                        </span>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.4px;">Health Alerts & Attention Items</h2>
                    </div>
                    <p class="text-sm text-secondary" style="max-width: 680px;">
                        Review changes in your recorded health patterns that may require monitoring, lifestyle adjustment, or follow-up.
                    </p>
                </div>
            </div>

            <!-- Severity Filter Pills -->
            <div class="filter-tabs mb-4">
                <button class="filter-tab ${this.activeFilter === 'ALL' ? 'active' : ''}" onclick="window.HealthAlertsManager.setFilter('ALL')">All Alerts</button>
                <button class="filter-tab ${this.activeFilter === 'ACTIVE' ? 'active' : ''}" onclick="window.HealthAlertsManager.setFilter('ACTIVE')">Active Items</button>
                <button class="filter-tab ${this.activeFilter === 'YELLOW' ? 'active' : ''}" onclick="window.HealthAlertsManager.setFilter('YELLOW')">Monitor (Yellow)</button>
                <button class="filter-tab ${this.activeFilter === 'RESOLVED' ? 'active' : ''}" onclick="window.HealthAlertsManager.setFilter('RESOLVED')">Resolved</button>
            </div>
        `;

        if (!alerts || alerts.length === 0) {
            html += `
                <div class="card-panel" style="text-align: center; padding: 48px 24px;">
                    <div style="width: 56px; height: 56px; border-radius: 18px; background: rgba(16, 185, 129, 0.12); color: #059669; display: flex; align-items: center; justify-content: center; margin: 0 auto 14px auto;">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin-bottom: 4px;">No current attention items</h3>
                    <p class="text-sm text-secondary" style="max-width: 480px; margin: 0 auto;">
                        Your recent recorded patterns are within your configured monitoring conditions and historical physiological baselines.
                    </p>
                </div>
            `;
        } else {
            html += `<div style="display: flex; flex-direction: column; gap: 16px;">`;

            alerts.forEach((alert, idx) => {
                const dateStr = new Date(alert.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                
                let badgeStyle = 'background: var(--blue-soft); border-color: var(--blue-primary); color: var(--blue-deep);';
                let iconSvg = 'ℹ️';
                let severityLabel = 'Normal Baseline';

                if (alert.severity === 'YELLOW') {
                    badgeStyle = 'background: rgba(245, 158, 11, 0.12); border-color: rgba(245, 158, 11, 0.3); color: #D97706;';
                    iconSvg = '⚠️';
                    severityLabel = 'Monitor';
                } else if (alert.severity === 'ORANGE') {
                    badgeStyle = 'background: rgba(234, 88, 12, 0.12); border-color: rgba(234, 88, 12, 0.3); color: #EA580C;';
                    iconSvg = '🔶';
                    severityLabel = 'Consider Consultation';
                } else if (alert.severity === 'RED') {
                    badgeStyle = 'background: rgba(239, 68, 68, 0.12); border-color: rgba(239, 68, 68, 0.3); color: #DC2626;';
                    iconSvg = '🚨';
                    severityLabel = 'Prompt Attention';
                } else if (alert.severity === 'GREEN') {
                    badgeStyle = 'background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.3); color: #059669;';
                    iconSvg = '✓';
                    severityLabel = 'Resolved / Baseline';
                }

                const isResolved = alert.status === 'Resolved' || alert.status === 'Acknowledged';

                html += `
                    <div class="card-panel hover-lift" style="padding: 24px; border-left: 4px solid ${alert.severity === 'YELLOW' ? '#F59E0B' : (alert.severity === 'GREEN' ? '#10B981' : '#F4AFC3')}; animation: fadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) backwards; animation-delay: ${idx * 60}ms;">
                        <div class="flex-between flex-wrap mb-2" style="gap: 12px;">
                            <div class="flex-gap" style="align-items: center;">
                                <span class="tag-btn active" style="${badgeStyle} font-weight: 700; font-size: 11.5px; cursor: default;">
                                    ${iconSvg} ${severityLabel}
                                </span>
                                <h4 style="font-size: 16px; font-weight: 800; color: var(--text-main);">${alert.title}</h4>
                            </div>
                            <span class="text-xs text-muted">Detected ${dateStr}</span>
                        </div>

                        <p style="font-size: 13.5px; color: var(--text-secondary); line-height: 1.55; margin-bottom: 14px;">
                            ${alert.reason}
                        </p>

                        <div class="grid-3 mb-3" style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 12px; padding: 12px 16px; font-size: 12px;">
                            <div>
                                <span style="color: var(--text-muted); font-weight: 700; display: block;">METRICS:</span>
                                <strong style="color: var(--text-main);">${alert.metrics || 'Wearable Telemetry'}</strong>
                            </div>
                            <div>
                                <span style="color: var(--text-muted); font-weight: 700; display: block;">SOURCE:</span>
                                <span style="color: var(--text-secondary);">${alert.data_source || 'FemCare Band'}</span>
                            </div>
                            <div>
                                <span style="color: var(--text-muted); font-weight: 700; display: block;">STATUS:</span>
                                <span style="color: ${isResolved ? '#059669' : '#D97706'}; font-weight: 700;">${alert.status}</span>
                            </div>
                        </div>

                        <div class="flex-between flex-wrap" style="gap: 12px;">
                            <span style="font-size: 12px; color: var(--text-secondary);">
                                💡 <strong>Recommended:</strong> ${alert.recommended_action}
                            </span>
                            <div class="flex-gap">
                                <button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('${alert.related_route || 'dashboard'}')">
                                    View Related Data
                                </button>
                                ${!isResolved ? `
                                    <button class="btn btn-primary btn-sm" onclick="window.HealthAlertsManager.resolveAlert(${alert.id})">
                                        Acknowledge & Resolve
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `</div>`;
        }

        container.innerHTML = html;
    },

    setFilter: function(filter) {
        this.activeFilter = filter;
        this.render();
    },

    resolveAlert: async function(alertId) {
        try {
            await window.ApiClient.put(`/alerts/${alertId}/resolve`);
            if (window.UI) window.UI.showToast('Alert marked as resolved.', 'success');
            this.render();
        } catch (e) {
            if (window.UI) window.UI.showToast('Failed to update alert.', 'error');
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.HealthAlertsManager.init();
});
