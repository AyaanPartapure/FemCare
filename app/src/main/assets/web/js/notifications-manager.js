// FemCare Centralized Notification & Health Insights Manager (REST API Integrated - Stage 13)

window.NotificationsManager = {
    activeCategory: 'ALL',
    unreadCount: 0,
    pollingInterval: null,

    init: async function() {
        await this.fetchUnreadCount();
        this.render();

        // Check unread count every 30 seconds if authenticated
        if (this.pollingInterval) clearInterval(this.pollingInterval);
        this.pollingInterval = setInterval(() => {
            if (window.ApiClient && window.ApiClient.getToken()) {
                this.fetchUnreadCount();
            }
        }, 30000);
    },

    fetchUnreadCount: async function() {
        if (!window.ApiClient || !window.ApiClient.getToken()) return 0;
        try {
            const res = await window.ApiClient.get('/notifications/unread-count');
            if (res && res.success) {
                this.unreadCount = res.unread_count || 0;
                this.updateBadgeUI();
                return this.unreadCount;
            }
        } catch (e) {
            console.warn('[Notifications] Error fetching unread count:', e);
        }
        return 0;
    },

    updateBadgeUI: function() {
        const badge = document.getElementById('notification-badge');
        if (badge) {
            if (this.unreadCount > 0) {
                badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
                badge.style.display = 'inline-flex';
            } else {
                badge.style.display = 'none';
            }
        }
    },

    fetchNotifications: async function() {
        if (!window.ApiClient) return [];
        try {
            const params = {};
            if (this.activeCategory && this.activeCategory !== 'ALL') {
                params.category = this.activeCategory;
            }
            const res = await window.ApiClient.get('/notifications', params);
            if (res && res.success) {
                this.unreadCount = res.unread_count || 0;
                this.updateBadgeUI();
                return res.notifications || [];
            }
        } catch (e) {
            console.warn('[Notifications] Error fetching notifications:', e);
        }
        return [];
    },

    render: async function() {
        const container = document.getElementById('alerts') || document.getElementById('notifications');
        if (!container) return;

        // Auto-evaluate background rules on page open
        if (window.ApiClient && window.ApiClient.getToken()) {
            await window.ApiClient.post('/notifications/evaluate', {}).catch(() => null);
        }

        const notifs = await this.fetchNotifications();

        let html = `
            <div class="page-header mb-4 flex-between" style="align-items: flex-start; flex-wrap: wrap; gap: 16px;">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 12px; background: var(--pink-soft); color: var(--pink-deep); font-size: 18px;">
                            🔔
                        </span>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.4px;">Notifications & Health Insights</h2>
                    </div>
                    <p class="text-sm text-secondary" style="max-width: 680px; margin: 0;">
                        Stay informed about device status, clinical report availability, menstrual reminders, and variations from your personal baselines.
                    </p>
                </div>

                <div class="flex-gap" style="align-items: center;">
                    <button class="btn btn-secondary btn-sm" onclick="window.NotificationsManager.markAllRead()" style="font-size: 12px; font-weight: 700;">
                        ✓ Mark All as Read
                    </button>
                </div>
            </div>

            <!-- Category Filter Tabs -->
            <div class="filter-tabs mb-4" style="display: flex; gap: 8px; flex-wrap: wrap;">
                <button class="filter-tab ${this.activeCategory === 'ALL' ? 'active' : ''}" onclick="window.NotificationsManager.setCategory('ALL')">All (${notifs.length})</button>
                <button class="filter-tab ${this.activeCategory === 'HEALTH_INSIGHT' ? 'active' : ''}" onclick="window.NotificationsManager.setCategory('HEALTH_INSIGHT')">🌸 Health Insights</button>
                <button class="filter-tab ${this.activeCategory === 'DEVICE' ? 'active' : ''}" onclick="window.NotificationsManager.setCategory('DEVICE')">⌚ Device Status</button>
                <button class="filter-tab ${this.activeCategory === 'REPORT' ? 'active' : ''}" onclick="window.NotificationsManager.setCategory('REPORT')">📄 Reports</button>
                <button class="filter-tab ${this.activeCategory === 'REMINDER' ? 'active' : ''}" onclick="window.NotificationsManager.setCategory('REMINDER')">⏰ Reminders</button>
            </div>
        `;

        if (!notifs || notifs.length === 0) {
            html += `
                <div class="card-panel" style="text-align: center; padding: 48px 24px; border-radius: 20px; background: var(--bg-card);">
                    <div style="width: 56px; height: 56px; border-radius: 18px; background: rgba(16, 185, 129, 0.1); color: #059669; display: flex; align-items: center; justify-content: center; font-size: 26px; margin: 0 auto 14px auto;">
                        ✓
                    </div>
                    <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main); margin-bottom: 4px;">You're all caught up</h3>
                    <p class="text-sm text-secondary" style="max-width: 480px; margin: 0 auto; line-height: 1.5;">
                        No unread notifications or attention items. Your recorded health patterns are tracking within personal baseline ranges.
                    </p>
                </div>
            `;
        } else {
            html += `<div style="display: flex; flex-direction: column; gap: 14px;">`;

            notifs.forEach((n, idx) => {
                const dateObj = new Date(n.created_at);
                const timeStr = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

                let catIcon = 'ℹ️';
                let catBadgeBg = 'var(--bg-main)';
                let catColor = 'var(--text-main)';

                if (n.category === 'DEVICE') {
                    catIcon = '⌚';
                    catBadgeBg = 'rgba(77, 167, 199, 0.12)';
                    catColor = '#2B7EA1';
                } else if (n.category === 'HEALTH_INSIGHT') {
                    catIcon = '🌸';
                    catBadgeBg = 'rgba(201, 108, 137, 0.12)';
                    catColor = '#C96C89';
                } else if (n.category === 'REPORT') {
                    catIcon = '📄';
                    catBadgeBg = 'rgba(126, 34, 206, 0.12)';
                    catColor = '#7E22CE';
                } else if (n.category === 'REMINDER') {
                    catIcon = '⏰';
                    catBadgeBg = 'rgba(245, 158, 11, 0.12)';
                    catColor = '#D97706';
                }

                // Action Routing
                let actionBtnHtml = '';
                if (n.category === 'DEVICE' || n.related_entity_type === 'device') {
                    actionBtnHtml = `<button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('device')">Open My Band</button>`;
                } else if (n.category === 'REPORT' || n.related_entity_type === 'report') {
                    actionBtnHtml = `<button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('reports')">View Report</button>`;
                } else if (n.type === 'CYCLE_REMINDER' || n.related_entity_type === 'cycle') {
                    actionBtnHtml = `<button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('menstrual')">Open Cycle Tracker</button>`;
                } else if (n.category === 'HEALTH_INSIGHT') {
                    actionBtnHtml = `<button class="btn btn-secondary btn-sm" onclick="window.navigateToRoute('health-trends')">View Trends</button>`;
                }

                const unreadStyle = !n.is_read ? 'border-left: 4px solid var(--pink-primary); background: linear-gradient(135deg, #FFFFFF 0%, #FFF5F8 100%);' : 'background: var(--bg-card);';

                html += `
                    <div class="card-panel hover-lift" style="padding: 20px 24px; border-radius: 18px; ${unreadStyle} animation: fadeUp 0.3s cubic-bezier(0.22, 1, 0.36, 1) backwards; animation-delay: ${idx * 40}ms;">
                        <div class="flex-between flex-wrap mb-2" style="gap: 10px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 8px; background: ${catBadgeBg}; color: ${catColor}; font-size: 14px;">
                                    ${catIcon}
                                </span>
                                <h4 style="font-size: 15.5px; font-weight: 800; color: var(--text-main); margin: 0;">${n.title}</h4>
                                ${!n.is_read ? `
                                    <span class="tag-btn active" style="background: rgba(201, 108, 137, 0.15); color: var(--pink-deep); border-color: var(--pink-primary); font-size: 9.5px; padding: 1px 6px; font-weight: 700;">
                                        NEW
                                    </span>
                                ` : ''}
                            </div>
                            <span class="text-xs text-muted">${timeStr}</span>
                        </div>

                        <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.55; margin: 0 0 14px 0;">
                            ${n.message}
                        </p>

                        <div class="flex-between flex-wrap" style="gap: 10px;">
                            <div class="flex-gap">
                                ${actionBtnHtml}
                            </div>
                            <div class="flex-gap">
                                ${!n.is_read ? `
                                    <button class="btn btn-secondary btn-sm" onclick="window.NotificationsManager.markRead(${n.id})" style="font-size: 11.5px; padding: 4px 10px;">
                                        Mark as Read
                                    </button>
                                ` : ''}
                                <button class="btn btn-secondary btn-sm" onclick="window.NotificationsManager.deleteNotification(${n.id})" style="font-size: 11.5px; padding: 4px 10px; color: var(--text-muted);" title="Dismiss">
                                    ✕
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `</div>`;
        }

        // Safety Disclaimer
        html += `
            <div style="margin-top: 24px; padding: 12px 18px; border-radius: 12px; background: var(--bg-main); border: 1px solid var(--border-color); font-size: 12px; color: var(--text-secondary); line-height: 1.5;">
                🛡️ <strong>Health Awareness Notice:</strong> Notifications and insights summarize observations from your recorded telemetry and personal historical norms. They are intended for self-care awareness and do not constitute formal medical diagnosis or emergency alerts.
            </div>
        `;

        container.innerHTML = html;
    },

    setCategory: function(cat) {
        this.activeCategory = cat;
        this.render();
    },

    markRead: async function(notifId) {
        try {
            await window.ApiClient.patch(`/notifications/${notifId}/read`);
            await this.fetchUnreadCount();
            this.render();
        } catch (e) {
            console.warn('[Notifications] Error marking read:', e);
        }
    },

    markAllRead: async function() {
        try {
            await window.ApiClient.post('/notifications/read-all');
            this.unreadCount = 0;
            this.updateBadgeUI();
            if (window.UI) window.UI.showToast('All notifications marked as read.', 'success');
            this.render();
        } catch (e) {
            console.warn('[Notifications] Error marking all read:', e);
        }
    },

    deleteNotification: async function(notifId) {
        try {
            await window.ApiClient.delete(`/notifications/${notifId}`);
            await this.fetchUnreadCount();
            this.render();
        } catch (e) {
            console.warn('[Notifications] Error deleting notification:', e);
        }
    }
};

// Aliases for compatibility
window.HealthAlertsManager = window.NotificationsManager;

document.addEventListener('DOMContentLoaded', () => {
    window.NotificationsManager.init();
});
