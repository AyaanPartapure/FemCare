// FemCare Health Report Generator & Printable Document Viewer (REST API Integrated)

window.HealthReportManager = {
    init: function() {
        this.render();
    },

    fetchReports: async function() {
        if (!window.ApiClient) return [];
        try {
            const res = await window.ApiClient.get('/reports');
            return res.reports || [];
        } catch (e) {
            console.warn('[Reports] Error fetching:', e);
            return [];
        }
    },

    render: async function() {
        const container = document.getElementById('reports');
        if (!container) return;

        const reports = await this.fetchReports();

        const reportTemplates = [
            {
                type: 'Weekly Health Summary',
                icon: '📊',
                timeRange: 'Past 7 Days',
                sources: 'Wearable PPG + EDA + Accelerometer',
                bg: 'linear-gradient(135deg, rgba(230, 247, 253, 0.6) 0%, #FFFFFF 100%)',
                desc: 'Weekly 7-day vitals, average resting heart rate, nocturnal autonomic tone, and sleep latency.'
            },
            {
                type: 'Monthly Health Summary',
                icon: '📈',
                timeRange: 'Past 30 Days',
                sources: 'Continuous Multi-Sensor Telemetry',
                bg: 'linear-gradient(135deg, rgba(251, 225, 234, 0.6) 0%, #FFFFFF 100%)',
                desc: '30-day physiological summary covering resting heart rate baseline, HRV recovery, and activity trends.'
            },
            {
                type: 'Cycle & Symptom Report',
                icon: '🌸',
                timeRange: 'Current & Past 3 Cycles',
                sources: 'Cycle Log + Basal Temp + Symptom Log',
                bg: 'linear-gradient(135deg, rgba(251, 225, 234, 0.4) 0%, rgba(230, 247, 253, 0.4) 100%)',
                desc: 'Menstrual cycle regularity, luteal temperature surge, flow patterns, and recorded symptom frequency.'
            },
            {
                type: 'Stress & Sleep Report',
                icon: '🌙',
                timeRange: 'Past 14 Days',
                sources: 'GSR / EDA Conductance + Sleep Staging',
                bg: 'linear-gradient(135deg, rgba(230, 247, 253, 0.7) 0%, #FFFFFF 100%)',
                desc: 'Autonomic nervous system recovery, nocturnal sleep architecture, and sympathetic stress episodes.'
            },
            {
                type: 'Life Stage Summary',
                icon: '🛡️',
                timeRange: 'All Recorded History',
                sources: 'Clinical Rule Engine + Profile',
                bg: 'linear-gradient(135deg, #FFFFFF 0%, rgba(248, 250, 252, 1) 100%)',
                desc: 'Adaptive baseline thresholds, PCOS Rotterdam pattern analysis, and Thyroid lab correlations.'
            },
            {
                type: 'Physician Consultation Export',
                icon: '🩺',
                timeRange: 'Comprehensive Longitudinal',
                sources: 'All Telemetry + Symptoms + Labs',
                bg: 'linear-gradient(135deg, rgba(251, 225, 234, 0.5) 0%, #FFFFFF 100%)',
                desc: 'Comprehensive multi-page clinical overview formatted for healthcare provider review.'
            }
        ];

        let html = `
            <div class="page-header mb-4 flex-between" style="align-items: flex-start;">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                        </span>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.4px;">Health Reports</h2>
                    </div>
                    <p class="text-sm text-secondary" style="max-width: 680px;">
                        Generate summaries from your wearable, cycle, and user-confirmed health records for personal awareness or clinical consultation.
                    </p>
                </div>
            </div>

            <!-- Report Types Cards Grid -->
            <h3 class="mb-3" style="font-size: 17px; font-weight: 800; color: var(--text-main);">Available Report Formats</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 18px; margin-bottom: 32px;">
        `;

        reportTemplates.forEach((t, idx) => {
            html += `
                <div class="card-panel hover-lift" style="background: ${t.bg}; border-color: var(--border-color); padding: 22px; display: flex; flex-direction: column; animation: fadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) backwards; animation-delay: ${idx * 50}ms;">
                    <div class="flex-between mb-2">
                        <span style="font-size: 24px;">${t.icon}</span>
                        <span class="tag-btn" style="font-size: 11px; padding: 3px 8px; cursor: default;">${t.timeRange}</span>
                    </div>
                    <h4 style="font-size: 16px; font-weight: 800; margin-bottom: 6px; color: var(--text-main);">${t.type}</h4>
                    <p style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 14px; flex: 1;">${t.desc}</p>
                    <div style="border-top: 1px solid rgba(34, 48, 66, 0.06); padding-top: 12px; margin-bottom: 14px;">
                        <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 2px;">DATA SOURCES:</span>
                        <span style="font-size: 11.5px; color: var(--text-secondary);">${t.sources}</span>
                    </div>
                    <button class="btn btn-secondary btn-sm" style="width: 100%;" onclick="window.HealthReportManager.generateReport('${t.type}', this)">
                        <span>Generate ${t.type.split(' ')[0]} Report</span>
                    </button>
                </div>
            `;
        });

        html += `
            </div>

            <!-- Existing Generated Reports Archive -->
            <div class="card-panel">
                <div class="flex-between mb-4">
                    <div>
                        <h3 style="font-size: 18px; font-weight: 800;">Generated Reports Archive</h3>
                        <span class="text-xs text-muted">Complete digital health records ready for download & print</span>
                    </div>
                </div>
        `;

        if (reports.length === 0) {
            html += `
                <div style="text-align: center; padding: 40px 20px;">
                    <div style="width: 52px; height: 52px; border-radius: 16px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; margin: 0 auto 12px auto;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    </div>
                    <h4 style="font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">No reports in archive yet</h4>
                    <p class="text-sm text-secondary mb-3">Choose any report format above to generate an instant clinical summary.</p>
                </div>
            `;
        } else {
            html += `<div style="display: flex; flex-direction: column; gap: 12px;">`;
            reports.forEach(r => {
                const dateStr = new Date(r.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                html += `
                    <div class="flex-between flex-wrap" style="padding: 16px 20px; background: var(--bg-main); border-radius: 16px; border: 1px solid var(--border-color); gap: 14px;">
                        <div>
                            <div class="flex-gap" style="align-items: center; margin-bottom: 3px;">
                                <strong style="font-size: 15px; color: var(--text-main);">${r.report_type}</strong>
                                <span class="tag-btn active" style="background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.3); color: #059669; font-weight: 700; font-size: 11px; padding: 2px 8px; cursor: default;">Generated</span>
                            </div>
                            <span class="text-xs text-muted">Generated ${dateStr} · PDF / Print Ready</span>
                        </div>

                        <div class="flex-gap">
                            <button class="btn btn-secondary btn-sm" onclick="window.HealthReportManager.viewReportModal(${r.id})">
                                View Report
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="window.HealthReportManager.downloadPdf(${r.id})">
                                📥 PDF
                            </button>
                            <button class="btn btn-primary btn-sm" onclick="window.HealthReportManager.printReport(${r.id})">
                                Print
                            </button>
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
        }

        html += `</div>`;
        container.innerHTML = html;
    },

    generateReport: async function(type = 'Comprehensive Clinical Health Summary', btnEl = null) {
        if (btnEl) {
            btnEl.disabled = true;
            btnEl.innerHTML = `<svg class="spinner-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="10"></circle></svg> <span>Generating...</span>`;
        }

        try {
            if (window.UI) window.UI.showToast('Compiling clinical records from database...', 'info');
            const res = await window.ApiClient.post('/reports/generate', { report_type: type });
            if (window.UI) window.UI.showToast('Health report generated successfully.', 'success');
            await this.render();
            if (res.report) {
                this.viewReportModal(res.report.id);
            }
        } catch (err) {
            if (window.UI) window.UI.showToast('Failed to generate report.', 'error');
        } finally {
            if (btnEl) {
                btnEl.disabled = false;
                btnEl.innerHTML = `<span>Generate ${type.split(' ')[0]} Report</span>`;
            }
        }
    },

    viewReportModal: async function(reportId) {
        try {
            const res = await window.ApiClient.get(`/reports/${reportId}`);
            const rep = res.report;
            const s = rep.summary || {};
            const p = s.patient_info || {};
            const cov = s.data_availability || {};
            const vit = s.vital_trends || {};
            const cyc = s.cycle_profile || {};
            const syms = s.symptom_overview || [];
            const aw = s.hormonal_health_awareness || {};
            const ins = s.cdss_insights || [];

            let modal = document.getElementById('report-detail-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'report-detail-modal';
                modal.className = 'modal hidden';
                document.body.appendChild(modal);
            }

            modal.innerHTML = `
                <div class="modal-content card-panel" style="max-width: 760px; max-height: 90vh; overflow-y: auto; padding: 36px 32px; border-radius: 26px;">
                    <div class="flex-between mb-4" style="border-bottom: 2px solid var(--border-color); padding-bottom: 16px; align-items: flex-start;">
                        <div>
                            <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: var(--pink-deep); background: var(--pink-soft); padding: 4px 10px; border-radius: 9999px; margin-bottom: 6px;">
                                📄 Clinical Decision Support Document
                            </div>
                            <h2 style="font-size: 22px; font-weight: 800; color: var(--text-main); margin-bottom: 2px;">${rep.report_type}</h2>
                            <span class="text-xs text-secondary">Generated on ${new Date(rep.created_at).toLocaleString()}</span>
                        </div>
                        <div class="flex-gap">
                            <button class="btn btn-secondary btn-sm" onclick="window.HealthReportManager.downloadPdf(${rep.id})">
                                📥 Download PDF
                            </button>
                            <button class="btn btn-primary btn-sm" onclick="window.HealthReportManager.printReport(${rep.id})">
                                🖨️ Print
                            </button>
                            <button class="icon-btn" onclick="window.UI.closeModal('report-detail-modal')" aria-label="Close">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                        </div>
                    </div>

                    <!-- 1. Patient Demographics -->
                    <div class="card-panel mb-3" style="background: var(--bg-main); padding: 18px 20px;">
                        <h4 style="font-size: 12.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">1. Patient Baseline</h4>
                        <div class="grid-3" style="font-size: 13px; gap: 8px;">
                            <div><strong>Name:</strong> ${p.name || 'N/A'}</div>
                            <div><strong>DOB:</strong> ${p.dob || 'N/A'}</div>
                            <div><strong>Life Stage:</strong> ${p.life_stage || 'N/A'}</div>
                            <div><strong>BMI:</strong> ${p.bmi || 'N/A'}</div>
                            <div><strong>Height:</strong> ${p.height || 'N/A'}</div>
                            <div><strong>Weight:</strong> ${p.weight || 'N/A'}</div>
                        </div>
                    </div>

                    <!-- 2. Data Coverage & Provenance -->
                    <div class="card-panel mb-3" style="background: var(--bg-main); padding: 18px 20px;">
                        <h4 style="font-size: 12.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">2. Data Coverage & Sources</h4>
                        <div class="two-col-layout" style="font-size: 13px; gap: 10px;">
                            <div><strong>Wearable Telemetry:</strong> ${cov.wearable_data_points || 0} recorded sample(s)</div>
                            <div><strong>Cycle History:</strong> ${cov.cycle_records || 0} cycle(s) logged</div>
                            <div><strong>Symptom Logs:</strong> ${cov.symptom_records || 0} entry/entries</div>
                            <div><strong>IoT Band Status:</strong> ${cov.band_status || 'Disconnected'}</div>
                        </div>
                    </div>

                    <!-- 3. Telemetry & Physiological Baseline -->
                    <div class="card-panel mb-3" style="background: var(--bg-main); padding: 18px 20px;">
                        <h4 style="font-size: 12.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">3. Physiological Telemetry</h4>
                        <div class="two-col-layout" style="font-size: 13px; gap: 10px;">
                            <div><strong>Resting Heart Rate:</strong> ${vit.resting_hr || 'No telemetry'}</div>
                            <div><strong>HRV Recovery:</strong> ${vit.hrv_baseline || 'No telemetry'}</div>
                            <div><strong>Basal Body Temp:</strong> ${vit.basal_temperature || 'No telemetry'}</div>
                            <div><strong>Telemetry Source:</strong> ${vit.telemetry_source || 'None'}</div>
                        </div>
                    </div>

                    <!-- 4. Menstrual & Cycle Profile -->
                    <div class="card-panel mb-3" style="background: var(--bg-main); padding: 18px 20px;">
                        <h4 style="font-size: 12.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">4. Menstrual & Reproductive Profile</h4>
                        <div class="two-col-layout" style="font-size: 13px; gap: 10px; margin-bottom: 6px;">
                            <div><strong>Current Phase:</strong> ${cyc.current_phase || 'No data recorded'}</div>
                            <div><strong>Average Cycle Length:</strong> ${cyc.average_length || '28 days'}</div>
                            <div><strong>Average Duration:</strong> ${cyc.duration || '5 days'}</div>
                            <div><strong>Last Period Start:</strong> ${cyc.last_recorded_start || 'None'}</div>
                        </div>
                    </div>

                    <!-- 5. Symptoms Overview -->
                    <div class="card-panel mb-3" style="background: var(--bg-main); padding: 18px 20px;">
                        <h4 style="font-size: 12.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">5. Recorded Symptom History</h4>
                        ${syms.length > 0 ? `
                            <div style="display: flex; flex-direction: column; gap: 6px;">
                                ${syms.map(sm => `
                                    <div class="flex-between" style="padding: 6px 10px; background: rgba(34, 48, 66, 0.03); border-radius: 8px; font-size: 12.5px;">
                                        <span><strong>${sm.symptom}</strong> <small style="color: var(--text-muted);">(${sm.severity || 'Moderate'})</small></span>
                                        <span class="text-xs text-muted">${sm.timestamp ? sm.timestamp.slice(0, 10) : ''} · Pain: ${sm.pain_level !== null && sm.pain_level !== undefined ? sm.pain_level : '—'}/10</span>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `
                            <p style="font-size: 13px; color: var(--text-secondary); margin: 0;">No symptoms logged in recorded tracking period.</p>
                        `}
                    </div>

                    <!-- 6. Hormonal Health Pattern Awareness -->
                    <div class="card-panel mb-3" style="background: var(--bg-main); padding: 18px 20px;">
                        <h4 style="font-size: 12.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">6. Hormonal Pattern Awareness</h4>
                        <div style="font-size: 13px; display: flex; flex-direction: column; gap: 6px;">
                            <div>• <strong>PCOS Pattern:</strong> ${aw.pcos_pattern?.status || 'Not Assessed'}</div>
                            <div>• <strong>Thyroid Pattern:</strong> ${aw.thyroid_pattern?.status || 'Not Assessed'}</div>
                            <div>• <strong>Early Puberty Pattern:</strong> ${aw.early_puberty_pattern?.status || 'Not Assessed'}</div>
                            <div>• <strong>Menopause / Midlife Context:</strong> ${aw.menopause_midlife_health?.status || 'Building History'}</div>
                        </div>
                    </div>

                    <!-- 7. CDSS Insights -->
                    <div class="card-panel mb-4" style="background: var(--bg-main); padding: 18px 20px;">
                        <h4 style="font-size: 12.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">7. CDSS Observations</h4>
                        <ul style="padding-left: 18px; font-size: 13px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 6px; margin: 0;">
                            ${ins.map(it => `<li>${it}</li>`).join('')}
                        </ul>
                    </div>

                    <!-- Clinical Disclaimer -->
                    <div style="background: rgba(244, 175, 195, 0.15); border: 1px solid var(--pink-primary); border-radius: 12px; padding: 12px 16px; margin-bottom: 24px;">
                        <p style="font-size: 11.5px; color: var(--pink-deep); line-height: 1.5; margin: 0;">
                            🛡️ <strong>Clinical Safety Notice:</strong> ${s.disclaimer || 'FemCare provides clinical decision support and health pattern awareness. It does not replace professional medical diagnosis or treatment.'}
                        </p>
                    </div>

                    <div class="flex-gap justify-end">
                        <button class="btn btn-secondary" onclick="window.UI.closeModal('report-detail-modal')">Close</button>
                        <button class="btn btn-secondary" onclick="window.HealthReportManager.downloadPdf(${rep.id})">📥 Download PDF</button>
                        <button class="btn btn-primary" onclick="window.HealthReportManager.printReport(${rep.id})">🖨️ Print Report</button>
                    </div>
                </div>
            `;

            window.UI.openModal('report-detail-modal');
        } catch (e) {
            console.error(e);
            if (window.UI) window.UI.showToast('Could not load report details.', 'error');
        }
    },

    downloadPdf: async function(reportId) {
        if (!window.ApiClient) return;
        try {
            if (window.UI) window.UI.showToast('Preparing PDF download...', 'info');
            const token = window.ApiClient.getToken();
            const baseUrl = window.API_BASE_URL || '/api';
            const response = await fetch(`${baseUrl}/reports/${reportId}/pdf`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
            if (!response.ok) throw new Error(`PDF request returned status ${response.status}`);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `FemCare_Health_Report_${reportId}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            if (window.UI) window.UI.showToast('PDF report downloaded.', 'success');
        } catch (e) {
            console.error('[Reports] PDF Download Error:', e);
            if (window.UI) window.UI.showToast('Failed to download PDF.', 'error');
        }
    },

    printReport: function(reportId) {
        window.print();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.HealthReportManager.init();
});

