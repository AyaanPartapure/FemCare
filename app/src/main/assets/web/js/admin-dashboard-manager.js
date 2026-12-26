// FemCare Admin & Developer System Observability Manager (Stage 15)

window.AdminDashboardManager = {
    currentTab: 'overview',
    systemData: null,
    autoRefreshTimer: null,

    init: function() {
        // Initial setup
    },

    fetchSystemStatus: async function() {
        if (!window.ApiClient || !window.ApiClient.getToken()) return null;
        try {
            const res = await window.ApiClient.get('/admin/system-status');
            if (res && res.success) {
                this.systemData = res;
                return res;
            }
        } catch (e) {
            console.warn('[Admin] Error fetching system status:', e);
        }
        return null;
    },

    render: async function() {
        const container = document.getElementById('admin');
        if (!container) return;

        const user = window.AuthManager ? window.AuthManager.getUser() : null;
        const isAdmin = user && (user.role === 'admin' || user.is_admin);

        if (!isAdmin) {
            container.innerHTML = `
                <div class="page-header mb-4">
                    <h2>Admin / Developer System Dashboard</h2>
                </div>
                <div class="card-panel" style="text-align: center; padding: 48px 24px; border-left: 4px solid #EF4444;">
                    <div style="font-size: 42px; margin-bottom: 16px;">🔒</div>
                    <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">Access Restricted</h3>
                    <p class="text-sm text-secondary" style="max-width: 480px; margin: 0 auto 20px auto;">
                        This dashboard is reserved for authorized system administrators and developers. Your account does not have administrative privileges.
                    </p>
                    <button class="btn btn-primary btn-sm" onclick="window.navigateToRoute('dashboard')">Return to User Dashboard</button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="page-header mb-4">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 44px; height: 44px; border-radius: 14px; background: rgba(99, 102, 241, 0.15); color: #6366F1; display: flex; align-items: center; justify-content: center; font-size: 22px;">
                            ⚙️
                        </div>
                        <div>
                            <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: var(--text-main);">System Status & Observability</h2>
                            <p class="text-sm text-secondary">Real-time health, database telemetry, pipeline diagnostics, and read-only inspection</p>
                        </div>
                    </div>

                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="tag-btn active" style="font-size: 11px; padding: 5px 12px; background: rgba(99, 102, 241, 0.1); color: #6366F1; border-color: rgba(99, 102, 241, 0.3);">
                            🛠️ Development Environment
                        </span>
                        <button class="btn btn-secondary btn-sm" onclick="window.AdminDashboardManager.render()" id="admin-refresh-btn">
                            🔄 Refresh
                        </button>
                    </div>
                </div>
            </div>

            <div id="admin-dashboard-content">
                <div style="text-align: center; padding: 40px;" class="text-muted">
                    Loading system observability metrics...
                </div>
            </div>
        `;

        const data = await this.fetchSystemStatus();
        const content = document.getElementById('admin-dashboard-content');
        if (!content) return;

        if (!data) {
            content.innerHTML = `
                <div class="card-panel" style="border-left: 4px solid #EF4444; padding: 24px;">
                    <strong style="color: #DC2626;">Unable to load system status.</strong>
                    <p class="text-sm text-secondary" style="margin: 6px 0 0 0;">Please check backend connectivity and admin authorization.</p>
                </div>
            `;
            return;
        }

        const counts = data.table_counts || {};
        const pipe = data.wearable_pipeline || {};
        const latestRead = pipe.latest_reading || {};
        const dbInfo = data.database || {};
        const femiai = data.femiai || {};
        const rep = data.reports || {};
        const notif = data.notifications || {};
        const errs = data.errors || {};

        content.innerHTML = `
            <!-- Top Status Cards Grid (6 Modules) -->
            <div class="grid-4 mb-4" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px;">
                <div class="card-panel" style="padding: 16px; border-top: 3px solid #10B981;">
                    <div class="flex-between mb-2">
                        <span class="text-xs text-muted" style="font-weight: 700;">FLASK API</span>
                        <span style="color: #059669; font-weight: 800; font-size: 12px;">● Healthy</span>
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: var(--text-main);">Online</div>
                    <span class="text-xs text-secondary">${data.api?.environment || 'Dev'} (CORS Active)</span>
                </div>

                <div class="card-panel" style="padding: 16px; border-top: 3px solid ${dbInfo.status === 'CONNECTED' ? '#10B981' : '#EF4444'};">
                    <div class="flex-between mb-2">
                        <span class="text-xs text-muted" style="font-weight: 700;">DATABASE</span>
                        <span style="color: ${dbInfo.status === 'CONNECTED' ? '#059669' : '#DC2626'}; font-weight: 800; font-size: 12px;">● ${dbInfo.status}</span>
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: var(--text-main);">${(dbInfo.engine || 'SQLite').toUpperCase()}</div>
                    <span class="text-xs text-secondary">${dbInfo.latency_ms || 0} ms query latency</span>
                </div>

                <div class="card-panel" style="padding: 16px; border-top: 3px solid #6366F1;">
                    <div class="flex-between mb-2">
                        <span class="text-xs text-muted" style="font-weight: 700;">WEARABLE PIPELINE</span>
                        <span style="color: #6366F1; font-weight: 800; font-size: 12px;">● ${counts.wearable_records > 0 ? 'Healthy' : 'Standby'}</span>
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: var(--text-main);">${(counts.wearable_records || 0).toLocaleString()}</div>
                    <span class="text-xs text-secondary">${pipe.records_today || 0} packets ingested today</span>
                </div>

                <div class="card-panel" style="padding: 16px; border-top: 3px solid #EC4899;">
                    <div class="flex-between mb-2">
                        <span class="text-xs text-muted" style="font-weight: 700;">FEMIAI CONTEXT</span>
                        <span style="color: #DB2777; font-weight: 800; font-size: 12px;">● ${femiai.status || 'Available'}</span>
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: var(--text-main);">Configured</div>
                    <span class="text-xs text-secondary">${femiai.total_conversations || 0} dialog threads</span>
                </div>

                <div class="card-panel" style="padding: 16px; border-top: 3px solid #F59E0B;">
                    <div class="flex-between mb-2">
                        <span class="text-xs text-muted" style="font-weight: 700;">REPORTS</span>
                        <span style="color: #D97706; font-weight: 800; font-size: 12px;">● ${rep.status || 'Operational'}</span>
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: var(--text-main);">${counts.reports || 0} Generated</div>
                    <span class="text-xs text-secondary">${rep.reports_today || 0} generated today</span>
                </div>

                <div class="card-panel" style="padding: 16px; border-top: 3px solid #8B5CF6;">
                    <div class="flex-between mb-2">
                        <span class="text-xs text-muted" style="font-weight: 700;">NOTIFICATIONS</span>
                        <span style="color: #7C3AED; font-weight: 800; font-size: 12px;">● ${notif.status || 'Operational'}</span>
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: var(--text-main);">${counts.notifications || 0} Total</div>
                    <span class="text-xs text-secondary">${notif.unread_notifications || 0} unread alerts</span>
                </div>
            </div>

            <!-- Two-Col: Wearable Pipeline Diagnostics & Database Table Counts -->
            <div class="two-col-layout mb-4">
                <!-- Wearable Pipeline Ingestion Card -->
                <div class="card-panel">
                    <h3 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin-bottom: 12px;">⌚ Wearable Pipeline & Telemetry Ingestion</h3>
                    
                    <div style="display: flex; flex-direction: column; gap: 10px; font-size: 13px;">
                        <div class="flex-between" style="padding-bottom: 8px; border-bottom: 1px solid var(--border-color);">
                            <span class="text-secondary">Latest Packet Timestamp:</span>
                            <strong>${latestRead.timestamp ? new Date(latestRead.timestamp).toLocaleTimeString() : 'None Recorded'}</strong>
                        </div>
                        <div class="flex-between" style="padding-bottom: 8px; border-bottom: 1px solid var(--border-color);">
                            <span class="text-secondary">Packet Source:</span>
                            <span class="tag-btn" style="font-size: 11px; padding: 2px 8px;">${latestRead.source || 'NONE'}</span>
                        </div>
                        <div class="flex-between" style="padding-bottom: 8px; border-bottom: 1px solid var(--border-color);">
                            <span class="text-secondary">Optical Signal Quality:</span>
                            <strong style="color: ${latestRead.quality_status === 'good' ? '#059669' : '#D97706'};">${(latestRead.quality_status || 'NO_DATA').toUpperCase()}</strong>
                        </div>
                        <div class="flex-between" style="padding-bottom: 8px; border-bottom: 1px solid var(--border-color);">
                            <span class="text-secondary">Simulator Status:</span>
                            <strong>${pipe.simulator_status || 'Inactive'}</strong>
                        </div>
                        <div class="flex-between">
                            <span class="text-secondary">Physical Hardware Validation:</span>
                            <span style="font-size: 12px; color: var(--text-muted);">${pipe.physical_hardware_status || 'Pending'}</span>
                        </div>
                    </div>
                </div>

                <!-- Database Table Counts Matrix -->
                <div class="card-panel">
                    <h3 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin-bottom: 12px;">🗄️ Database Table Inventory</h3>
                    
                    <div class="grid-4" style="grid-template-columns: repeat(3, 1fr); gap: 8px;">
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.users || 0}</div>
                            <span class="text-xs text-muted">users</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.devices || 0}</div>
                            <span class="text-xs text-muted">devices</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.menstrual_records || 0}</div>
                            <span class="text-xs text-muted">menstrual</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.symptoms || 0}</div>
                            <span class="text-xs text-muted">symptoms</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.reports || 0}</div>
                            <span class="text-xs text-muted">reports</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.notifications || 0}</div>
                            <span class="text-xs text-muted">notifications</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.daily_checkins || 0}</div>
                            <span class="text-xs text-muted">daily_checkins</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.assessments || 0}</div>
                            <span class="text-xs text-muted">assessments</span>
                        </div>
                        <div style="background: var(--bg-main); padding: 10px; border-radius: 10px; text-align: center;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main);">${counts.chat_conversations || 0}</div>
                            <span class="text-xs text-muted">chat_threads</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Safe Metadata Inspector Section (Users, Devices, Wearable Samples) -->
            <div class="card-panel mb-4">
                <div class="flex-between mb-3" style="flex-wrap: wrap; gap: 12px;">
                    <div>
                        <h3 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">🔍 Safe Metadata Inspector</h3>
                        <p class="text-xs text-secondary" style="margin: 2px 0 0 0;">Read-only administrative inspection (Strictly sanitized, zero passwords or secret tokens)</p>
                    </div>

                    <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                        <button class="filter-tab ${this.currentTab === 'users' ? 'active' : ''}" onclick="window.AdminDashboardManager.switchTab('users')">Users</button>
                        <button class="filter-tab ${this.currentTab === 'devices' ? 'active' : ''}" onclick="window.AdminDashboardManager.switchTab('devices')">Devices</button>
                        <button class="filter-tab ${this.currentTab === 'wearables' ? 'active' : ''}" onclick="window.AdminDashboardManager.switchTab('wearables')">Wearable Samples</button>
                        <button class="filter-tab ${this.currentTab === 'audit' ? 'active' : ''}" onclick="window.AdminDashboardManager.switchTab('audit')">🛡️ Audit Events</button>
                    </div>
                </div>

                <div id="admin-inspector-results" style="overflow-x: auto;">
                    <!-- Filled dynamically -->
                </div>
            </div>

            <!-- Recent Errors Card -->
            <div class="card-panel">
                <div class="flex-between mb-2">
                    <h3 style="font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;">⚠️ System Error Summary</h3>
                    <span class="tag-btn" style="font-size: 11px; padding: 2px 8px;">${errs.errors_today || 0} Errors Today</span>
                </div>
                
                ${errs.recent_errors && errs.recent_errors.length > 0 ? `
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                        ${errs.recent_errors.map(e => `
                            <div style="padding: 10px 14px; border-radius: 8px; background: var(--bg-main); border-left: 3px solid #EF4444; font-size: 12.5px;">
                                <div class="flex-between mb-1">
                                    <strong style="color: #DC2626;">[${e.module}] ${e.error_type}</strong>
                                    <span class="text-xs text-muted">${new Date(e.timestamp).toLocaleTimeString()}</span>
                                </div>
                                <div class="text-secondary" style="font-family: monospace; font-size: 11.5px;">${e.message}</div>
                            </div>
                        `).join('')}
                    </div>
                ` : `
                    <p class="text-xs text-muted" style="margin: 0;">✓ Zero system errors recorded in active memory buffer.</p>
                `}
            </div>
        `;

        this.switchTab(this.currentTab);
    },

    switchTab: async function(tab) {
        this.currentTab = tab;
        const target = document.getElementById('admin-inspector-results');
        if (!target) return;

        target.innerHTML = `<div style="text-align: center; padding: 20px;" class="text-muted">Loading ${tab} data...</div>`;

        try {
            if (tab === 'users') {
                const res = await window.ApiClient.get('/admin/users?limit=10');
                if (res && res.users) {
                    target.innerHTML = `
                        <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; text-align: left;">
                            <thead>
                                <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
                                    <th style="padding: 8px;">ID</th>
                                    <th style="padding: 8px;">EMAIL</th>
                                    <th style="padding: 8px;">FULL NAME</th>
                                    <th style="padding: 8px;">ROLE</th>
                                    <th style="padding: 8px;">DEVICES</th>
                                    <th style="padding: 8px;">RECORDS</th>
                                    <th style="padding: 8px;">CREATED</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${res.users.map(u => `
                                    <tr style="border-bottom: 1px solid var(--border-color);">
                                        <td style="padding: 8px; font-weight: 700;">#${u.id}</td>
                                        <td style="padding: 8px;">${u.email}</td>
                                        <td style="padding: 8px;">${u.full_name}</td>
                                        <td style="padding: 8px;"><span class="tag-btn" style="font-size: 10px; padding: 1px 6px;">${u.role}</span></td>
                                        <td style="padding: 8px;">${u.device_count}</td>
                                        <td style="padding: 8px;">${u.wearable_record_count}</td>
                                        <td style="padding: 8px; color: var(--text-muted); font-size: 11px;">${u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    `;
                }
            } else if (tab === 'devices') {
                const res = await window.ApiClient.get('/admin/devices?limit=10');
                if (res && res.devices) {
                    target.innerHTML = `
                        <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; text-align: left;">
                            <thead>
                                <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
                                    <th style="padding: 8px;">ID</th>
                                    <th style="padding: 8px;">DEVICE UID</th>
                                    <th style="padding: 8px;">USER ID</th>
                                    <th style="padding: 8px;">NAME</th>
                                    <th style="padding: 8px;">BATTERY</th>
                                    <th style="padding: 8px;">STATUS</th>
                                    <th style="padding: 8px;">LAST SYNC</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${res.devices.map(d => `
                                    <tr style="border-bottom: 1px solid var(--border-color);">
                                        <td style="padding: 8px; font-weight: 700;">#${d.id}</td>
                                        <td style="padding: 8px; font-family: monospace;">${d.device_uid}</td>
                                        <td style="padding: 8px;">User #${d.user_id}</td>
                                        <td style="padding: 8px;">${d.device_name}</td>
                                        <td style="padding: 8px;">${d.battery || 0}%</td>
                                        <td style="padding: 8px;"><span class="tag-btn" style="font-size: 10px; padding: 1px 6px;">${d.pairing_status}</span></td>
                                        <td style="padding: 8px; color: var(--text-muted); font-size: 11px;">${d.last_sync ? new Date(d.last_sync).toLocaleTimeString() : 'Never'}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    `;
                }
            } else if (tab === 'wearables') {
                const res = await window.ApiClient.get('/admin/wearable-samples?limit=10');
                if (res && res.samples) {
                    target.innerHTML = `
                        <table style="width: 100%; border-collapse: collapse; font-size: 12px; text-align: left;">
                            <thead>
                                <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
                                    <th style="padding: 6px;">ID</th>
                                    <th style="padding: 6px;">USER</th>
                                    <th style="padding: 6px;">TIME</th>
                                    <th style="padding: 6px;">HR</th>
                                    <th style="padding: 6px;">HRV</th>
                                    <th style="padding: 6px;">SPO2</th>
                                    <th style="padding: 6px;">TEMP</th>
                                    <th style="padding: 6px;">QUALITY</th>
                                    <th style="padding: 6px;">SOURCE</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${res.samples.map(s => `
                                    <tr style="border-bottom: 1px solid var(--border-color);">
                                        <td style="padding: 6px; font-weight: 700;">#${s.id}</td>
                                        <td style="padding: 6px;">#${s.user_id}</td>
                                        <td style="padding: 6px; font-size: 11px;">${s.timestamp ? new Date(s.timestamp).toLocaleTimeString() : ''}</td>
                                        <td style="padding: 6px; font-weight: 700;">${Math.round(s.heart_rate || 0)}</td>
                                        <td style="padding: 6px;">${Math.round(s.hrv || 0)}ms</td>
                                        <td style="padding: 6px;">${Math.round(s.spo2 || 0)}%</td>
                                        <td style="padding: 6px;">${(s.temperature || 0).toFixed(1)}°C</td>
                                        <td style="padding: 6px;"><span class="tag-btn" style="font-size: 10px; padding: 1px 4px;">${s.quality_status}</span></td>
                                        <td style="padding: 6px; font-size: 10.5px; color: var(--text-muted);">${s.source}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    `;
                }
            } else if (tab === 'audit') {
                const res = await window.ApiClient.get('/admin/audit-events?limit=10');
                if (res && res.events) {
                    target.innerHTML = `
                        <table style="width: 100%; border-collapse: collapse; font-size: 12px; text-align: left;">
                            <thead>
                                <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
                                    <th style="padding: 6px;">TIME</th>
                                    <th style="padding: 6px;">EVENT TYPE</th>
                                    <th style="padding: 6px;">CATEGORY</th>
                                    <th style="padding: 6px;">STATUS</th>
                                    <th style="padding: 6px;">USER</th>
                                    <th style="padding: 6px;">RESOURCE</th>
                                    <th style="padding: 6px;">SAFE METADATA</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${res.events.map(ev => {
                                    let statusColor = '#059669';
                                    if (ev.status === 'FAILURE') statusColor = '#DC2626';
                                    if (ev.status === 'DENIED') statusColor = '#D97706';
                                    const metaStr = ev.metadata ? (typeof ev.metadata === 'object' ? JSON.stringify(ev.metadata) : ev.metadata) : '—';
                                    return `
                                        <tr style="border-bottom: 1px solid var(--border-color);">
                                            <td style="padding: 6px; font-size: 11px; color: var(--text-muted); white-space: nowrap;">${ev.created_at ? new Date(ev.created_at).toLocaleTimeString() : ''}</td>
                                            <td style="padding: 6px; font-weight: 700; font-family: monospace;">${ev.event_type}</td>
                                            <td style="padding: 6px;"><span class="tag-btn" style="font-size: 10px; padding: 1px 6px;">${ev.event_category}</span></td>
                                            <td style="padding: 6px;"><span style="color: ${statusColor}; font-weight: 800; font-size: 11px;">● ${ev.status}</span></td>
                                            <td style="padding: 6px;">${ev.user_id ? `User #${ev.user_id}` : '<span class="text-muted">Anonymous</span>'}</td>
                                            <td style="padding: 6px; font-size: 11px;">${ev.resource_type ? `${ev.resource_type} #${ev.resource_id || ''}` : '—'}</td>
                                            <td style="padding: 6px; font-family: monospace; font-size: 11px; color: var(--text-secondary); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${metaStr}</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    `;
                }
            }
        } catch (err) {
            target.innerHTML = `<div style="padding: 20px; color: #EF4444;" class="text-sm">Failed to load ${tab} data: ${err.message || err}</div>`;
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.AdminDashboardManager.init();
});
