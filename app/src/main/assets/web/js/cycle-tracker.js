// FemCare Cycle Tracking, Period Logging, Calendar & Forecast Engine

window.CycleTracker = {
    summaryData: null,
    cycleRecords: [],
    currentCalYear: new Date().getFullYear(),
    currentCalMonth: new Date().getMonth(), // 0-indexed
    editingRecordId: null,

    init: function() {
        this.render();
    },

    render: async function() {
        await Promise.all([
            this.fetchSummary(),
            this.fetchRecords()
        ]);

        this.renderCycleView();
        this.syncDashboardWidget();
    },

    fetchSummary: async function() {
        if (!window.ApiClient || !window.ApiClient.getToken()) return;
        try {
            const res = await window.ApiClient.get('/cycles/summary');
            this.summaryData = res.cycle || res;
        } catch (e) {
            console.warn('[CycleTracker] Summary fetch failed:', e);
        }
    },

    fetchRecords: async function() {
        if (!window.ApiClient || !window.ApiClient.getToken()) return;
        try {
            const res = await window.ApiClient.get('/cycles');
            this.cycleRecords = res.cycles || [];
        } catch (e) {
            console.warn('[CycleTracker] Records fetch failed:', e);
        }
    },

    renderCycleView: function() {
        const container = document.getElementById('menstrual');
        if (!container) return;

        const s = this.summaryData || {
            has_data: false,
            current_day: 14,
            current_phase: 'Follicular Phase',
            phase_description: 'Based on your recorded cycle timing, you may currently be in the follicular phase.',
            average_cycle_length: 28,
            average_period_duration: 5,
            cycle_variability: 'More history needed to establish personal variability.',
            next_period_prediction: 'In 14 days',
            next_period_date: '',
            next_period_formatted: '',
            fertility_window: 'Estimated fertile window approaching in 2 days.',
            history_count: 0
        };

        const hasHistory = s.has_data && this.cycleRecords.length > 0;
        const cycleDay = s.current_day || 1;
        const avgCycle = s.average_cycle_length || 28;
        const progressPct = Math.min(100, Math.max(0, (cycleDay / avgCycle) * 100));

        // Format dates safely
        let forecastHtml = '';
        if (s.next_period_formatted && s.next_period_days !== null && s.next_period_days !== undefined) {
            const daysLabel = s.next_period_days === 0 ? 'Expected today' : (s.next_period_days > 0 ? `In ${s.next_period_days} day${s.next_period_days !== 1 ? 's' : ''}` : `${Math.abs(s.next_period_days)} days past forecast`);
            forecastHtml = `
                <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 16px; padding: 18px; margin-top: 12px;">
                    <div class="flex-between mb-2">
                        <span class="text-xs text-muted" style="font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">ESTIMATED START DATE</span>
                        <span class="data-badge" style="background: var(--pink-soft); color: var(--pink-deep); font-weight: 700; font-size: 11px;">● ${hasHistory ? 'Cycle History' : 'Estimated'}</span>
                    </div>
                    <div class="flex-between" style="align-items: baseline;">
                        <span style="font-size: 24px; font-weight: 800; color: var(--text-main);">${s.next_period_formatted}</span>
                        <strong style="color: var(--pink-deep); font-size: 14px; font-weight: 700;">${daysLabel}</strong>
                    </div>
                    <div class="flex-between mt-3" style="font-size: 12px; color: var(--text-secondary); border-top: 1px solid var(--border-color); padding-top: 10px;">
                        <span>Basis: ${s.history_count} recorded cycle${s.history_count !== 1 ? 's' : ''}</span>
                        <span>Avg Cycle: <strong>${avgCycle} days</strong></span>
                    </div>
                </div>
            `;
        } else {
            forecastHtml = `
                <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 16px; padding: 18px; margin-top: 12px; text-align: center;">
                    <p class="text-sm text-secondary">Log your first period to activate personalized date forecasts.</p>
                </div>
            `;
        }

        container.innerHTML = `
            <div class="page-header mb-4">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                    <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"></circle><line x1="12" y1="2" x2="12" y2="4"></line></svg>
                    </span>
                    <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">Cycle Health & Hormonal Rhythm</h2>
                </div>
                <p class="text-sm text-secondary">
                    Personalized menstrual cycle tracking, longitudinal periodicity, and estimated fertility windows.
                </p>
            </div>


            <!-- Inline Quick Period Log Panel -->
            <div id="inline-period-log-panel" class="card-panel mb-4 hidden" style="background: linear-gradient(135deg, #FFFFFF 0%, #FFF0F5 100%); border: 2px solid var(--pink-primary); border-radius: 24px; padding: 28px; box-shadow: 0 12px 36px rgba(244, 175, 195, 0.25);">
                <div class="flex-between mb-3">
                    <div>
                        <h3 id="inline-period-title" style="font-size: 20px; font-weight: 800; color: var(--text-main);">Log Period Entry</h3>
                        <p class="text-sm text-secondary">Record period start date, flow intensity, and symptoms to calibrate your cycle forecast.</p>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('inline-period-log-panel').classList.add('hidden')">✕ Close</button>
                </div>

                <form id="inline-period-form" onsubmit="window.CycleTracker.savePeriod(event)">
                    <div id="inline-period-error" class="hidden" style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); color: #EF4444; padding: 10px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; margin-bottom: 16px;"></div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px;">
                        <div>
                            <label class="form-label" for="inline-period-start" style="font-weight: 700;">Period Start Date *</label>
                            <input type="date" id="inline-period-start" class="form-control" required style="padding: 10px 14px; border-radius: 12px; font-size: 14px;">
                        </div>
                        <div id="inline-period-end-wrapper">
                            <label class="form-label" for="inline-period-end" style="font-weight: 700;">Period End Date (Optional)</label>
                            <input type="date" id="inline-period-end" class="form-control" style="padding: 10px 14px; border-radius: 12px; font-size: 14px;" disabled>
                        </div>
                    </div>

                    <div style="margin-bottom: 16px;">
                        <label style="display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; cursor: pointer;">
                            <input type="checkbox" id="inline-period-ongoing-check" checked onchange="window.CycleTracker.toggleOngoingState(this.checked)">
                            <span>Period is currently ongoing</span>
                        </label>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label" style="font-weight: 700;">Flow Intensity</label>
                        <div class="flow-selector-group" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;">
                            <button type="button" class="flow-choice-btn" data-flow="Light" onclick="window.CycleTracker.setFlowChoice('Light')">Light</button>
                            <button type="button" class="flow-choice-btn active" data-flow="Medium" onclick="window.CycleTracker.setFlowChoice('Medium')">Medium</button>
                            <button type="button" class="flow-choice-btn" data-flow="Heavy" onclick="window.CycleTracker.setFlowChoice('Heavy')">Heavy</button>
                            <button type="button" class="flow-choice-btn" data-flow="Very Heavy" onclick="window.CycleTracker.setFlowChoice('Very Heavy')">Very Heavy</button>
                        </div>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label" style="font-weight: 700;">Associated Symptoms (Optional)</label>
                        <div id="inline-period-symptoms-chips" style="display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 0;"></div>
                    </div>

                    <div class="form-group mb-4">
                        <label class="form-label" for="inline-period-notes" style="font-weight: 700;">Notes / Observations</label>
                        <input type="text" id="inline-period-notes" class="form-control" placeholder="e.g. Mild cramps on day 1, standard flow" style="border-radius: 12px; padding: 10px 14px;">
                    </div>

                    <div style="display: flex; gap: 12px; justify-content: flex-end;">
                        <button type="button" class="btn btn-secondary" onclick="document.getElementById('inline-period-log-panel').classList.add('hidden')">Cancel</button>
                        <button type="submit" id="inline-period-save-btn" class="btn btn-primary" style="padding: 10px 26px; font-weight: 700;">Save Period Record</button>
                    </div>
                </form>
            </div>

            <!-- Top Two Cards: Current Phase + Next Period Forecast -->
            <div class="cycle-hero-grid mb-4">

                
                <!-- 1. Current Phase Card -->
                <div class="card-panel" style="background: linear-gradient(135deg, rgba(251, 225, 234, 0.5) 0%, #FFFFFF 100%); border-color: var(--pink-primary); padding: 24px;">
                    <div class="flex-between mb-2">
                        <span class="tag-btn active" style="font-size: 11px; padding: 3px 10px;">Estimated Cycle Phase</span>
                        <span style="font-size: 13px; font-weight: 700; color: var(--pink-deep);">Cycle Day ${hasHistory ? cycleDay : '--'}</span>
                    </div>

                    <h3 id="cycle-phase-val" style="font-size: 26px; font-weight: 800; color: var(--pink-deep); margin-bottom: 6px; letter-spacing: -0.3px;">
                        ${hasHistory ? s.current_phase : 'No cycle records yet'}
                    </h3>

                    <p class="text-sm text-secondary mb-3" style="line-height: 1.55;">
                        ${s.phase_description || 'Add your period dates to begin viewing personalized cycle patterns.'}
                    </p>

                    <!-- Cycle Progress Bar Visual -->
                    <div class="cycle-progress-bar-container">
                        <div class="flex-between text-xs text-muted mb-1" style="font-weight: 700;">
                            <span>Day 1 (Period)</span>
                            <span>Day ${Math.round(avgCycle / 2)} (Ovulation)</span>
                            <span>Day ${avgCycle} (Next)</span>
                        </div>
                        <div class="cycle-phase-track">
                            <div class="phase-segment phase-menstrual-seg" title="Menstrual Phase (Days 1–5)"></div>
                            <div class="phase-segment phase-follicular-seg" title="Follicular Phase (Days 6–12)"></div>
                            <div class="phase-segment phase-ovulation-seg" title="Ovulatory Window (Days 13–16)"></div>
                            <div class="phase-segment phase-luteal-seg" title="Luteal Phase (Days 17–${avgCycle})"></div>
                            ${hasHistory ? `<div class="cycle-day-marker" style="left: ${progressPct}%;" title="Current: Day ${cycleDay}"></div>` : ''}
                        </div>
                        <div class="cycle-phase-legend">
                            <span class="phase-legend-item"><span class="legend-dot" style="background: var(--pink-primary);"></span> Menstrual</span>
                            <span class="phase-legend-item"><span class="legend-dot" style="background: var(--blue-primary);"></span> Follicular</span>
                            <span class="phase-legend-item"><span class="legend-dot" style="background: #C084FC;"></span> Ovulatory</span>
                            <span class="phase-legend-item"><span class="legend-dot" style="background: #FCD34D;"></span> Luteal</span>
                        </div>
                    </div>

                    <!-- Secondary Metas -->
                    <div class="flex-between flex-wrap" style="font-size: 12.5px; border-top: 1px solid var(--border-color); padding-top: 14px; gap: 10px;">
                        <div>
                            <span class="text-muted">Estimated Fertile Window: </span>
                            <strong style="color: var(--text-main);">${s.fertility_window}</strong>
                        </div>
                    </div>

                    <!-- Current Cycle Guidance Card -->
                    ${hasHistory && s.current_guidance ? `
                    <div style="margin-top: 14px; padding: 12px 14px; background: rgba(244, 175, 195, 0.12); border: 1px solid rgba(244, 175, 195, 0.4); border-radius: 12px; font-size: 12.5px; color: var(--text-main);">
                        <strong style="color: var(--pink-deep);">✨ Current Phase Guidance: </strong> ${s.current_guidance}
                    </div>
                    ` : ''}

                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 8px;">
                        ℹ️ ${s.disclaimer || 'Cycle and fertile-window estimates can vary and should not be used as a sole method of contraception.'}
                    </div>
                </div>

                <!-- 2. Next Period Forecast Card -->
                <div class="card-panel" style="padding: 24px; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div class="flex-between mb-1">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Next Period Forecast</h3>
                                <span class="tag-btn" style="font-size: 10px; cursor: default; background: var(--pink-soft); color: var(--pink-deep); font-weight: 800;">${s.confidence || (hasHistory ? (s.history_count === 1 ? 'Initial Estimate' : 'Personalized Estimate') : 'No History')}</span>
                            </div>
                            <button class="btn btn-secondary btn-sm" onclick="window.CycleTracker.openLogModal()">+ Log Period</button>
                        </div>
                        <p class="text-sm text-secondary">Calculated from your verified historical cycle intervals.</p>
                        ${forecastHtml}
                    </div>

                    <div style="margin-top: 14px; padding: 12px 14px; background: var(--blue-light); border: 1px solid var(--blue-primary); border-radius: 12px; font-size: 12px; color: var(--blue-deep);">
                        <strong>Cycle Variability: </strong> ${s.cycle_variability}
                    </div>
                </div>
            </div>

            <!-- Calendar and History Grid -->
            <div class="two-col-layout mb-4">
                
                <!-- 3. Interactive Monthly Calendar -->
                <div class="cycle-calendar-card">
                    <div class="calendar-header-nav">
                        <div>
                            <h3 id="cal-month-title" style="font-size: 18px; font-weight: 800; color: var(--text-main);">
                                ${this.getMonthName(this.currentCalMonth)} ${this.currentCalYear}
                            </h3>
                            <span class="text-xs text-secondary">Click any date to log a period or symptom</span>
                        </div>
                        <div class="flex-gap" style="align-items: center;">
                            <button class="calendar-nav-btn" onclick="window.CycleTracker.prevMonth()" title="Previous Month">←</button>
                            <button class="btn btn-secondary btn-sm" onclick="window.CycleTracker.goToToday()">Today</button>
                            <button class="calendar-nav-btn" onclick="window.CycleTracker.nextMonth()" title="Next Month">→</button>
                        </div>
                    </div>

                    <div class="calendar-grid">
                        <div class="calendar-day-header">Sun</div>
                        <div class="calendar-day-header">Mon</div>
                        <div class="calendar-day-header">Tue</div>
                        <div class="calendar-day-header">Wed</div>
                        <div class="calendar-day-header">Thu</div>
                        <div class="calendar-day-header">Fri</div>
                        <div class="calendar-day-header">Sat</div>
                        ${this.generateCalendarCellsHtml()}
                    </div>

                    <div class="flex-gap mt-3" style="font-size: 11.5px; color: var(--text-secondary); flex-wrap: wrap; border-top: 1px solid var(--border-color); padding-top: 12px;">
                        <span style="display: inline-flex; align-items: center; gap: 4px;">
                            <span style="width: 10px; height: 10px; border-radius: 3px; background: var(--pink-soft); border: 1px solid var(--pink-primary);"></span> Recorded Period
                        </span>
                        <span style="display: inline-flex; align-items: center; gap: 4px;">
                            <span style="width: 10px; height: 10px; border-radius: 3px; background: rgba(244, 175, 195, 0.15); border: 1px dashed var(--pink-primary);"></span> Forecasted Period
                        </span>
                        <span style="display: inline-flex; align-items: center; gap: 4px;">
                            <span style="width: 10px; height: 10px; border-radius: 3px; border: 2px solid var(--blue-deep);"></span> Today
                        </span>
                    </div>
                </div>

                <!-- 4. Period History List -->
                <div class="card-panel" style="padding: 24px;">
                    <div class="flex-between mb-3">
                        <div>
                            <h3 style="font-size: 18px; font-weight: 800; color: var(--text-main);">Period History</h3>
                            <p class="text-xs text-secondary">Logged menstrual chapters (Newest first)</p>
                        </div>
                        <span class="tag-btn" style="font-size: 11px; cursor: default;">${this.cycleRecords.length} Records</span>
                    </div>

                    <div class="period-history-list">
                        ${this.generateHistoryListHtml()}
                    </div>
                </div>
            </div>
        `;
    },

    syncDashboardWidget: function() {
        const s = this.summaryData;
        if (!s) return;

        const cycleDayEl = document.getElementById('cycle-day-val');
        const cyclePhaseEl = document.getElementById('cycle-phase-val');
        const nextPeriodEl = document.getElementById('next-period-val');
        const cycleFertilityEl = document.getElementById('cycle-fertility-val');

        if (cycleDayEl && s.current_day) cycleDayEl.textContent = `Day ${s.current_day}`;
        if (cyclePhaseEl && s.current_phase) cyclePhaseEl.textContent = s.current_phase;
        if (nextPeriodEl && s.next_period_prediction) nextPeriodEl.textContent = s.next_period_prediction;
        if (cycleFertilityEl && s.fertility_window) cycleFertilityEl.textContent = s.fertility_window;
    },

    // Calendar Generation
    getMonthName: function(m) {
        const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return names[m];
    },

    prevMonth: function() {
        this.currentCalMonth--;
        if (this.currentCalMonth < 0) {
            this.currentCalMonth = 11;
            this.currentCalYear--;
        }
        this.renderCycleView();
    },

    nextMonth: function() {
        this.currentCalMonth++;
        if (this.currentCalMonth > 11) {
            this.currentCalMonth = 0;
            this.currentCalYear++;
        }
        this.renderCycleView();
    },

    goToToday: function() {
        const now = new Date();
        this.currentCalYear = now.getFullYear();
        this.currentCalMonth = now.getMonth();
        this.renderCycleView();
    },

    generateCalendarCellsHtml: function() {
        const year = this.currentCalYear;
        const month = this.currentCalMonth;
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrevMonth = new Date(year, month, 0).getDate();

        const todayObj = new Date();
        const todayStr = `${todayObj.getFullYear()}-${String(todayObj.getMonth() + 1).padStart(2, '0')}-${String(todayObj.getDate()).padStart(2, '0')}`;

        // Build set of recorded period dates
        const periodDates = new Set();
        this.cycleRecords.forEach(r => {
            if (!r.start_date) return;
            const startD = new Date(r.start_date + 'T00:00:00');
            const endD = r.end_date ? new Date(r.end_date + 'T00:00:00') : new Date(startD.getTime() + 4 * 86400000);
            
            let cur = new Date(startD);
            while (cur <= endD) {
                const s = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
                periodDates.add(s);
                cur = new Date(cur.getTime() + 86400000);
            }
        });

        // Build set of forecast period dates across future cycles (up to 6 cycles ahead)
        const forecastDates = new Set();
        if (this.summaryData && this.summaryData.latest_period && this.summaryData.latest_period.start_date) {
            const latestStart = new Date(this.summaryData.latest_period.start_date + 'T00:00:00');
            const avgCycle = this.summaryData.average_cycle_length || 28;
            const dur = this.summaryData.average_period_duration || 5;

            for (let c = 1; c <= 6; c++) {
                const nextStart = new Date(latestStart.getTime() + c * avgCycle * 86400000);
                for (let i = 0; i < dur; i++) {
                    const cur = new Date(nextStart.getTime() + i * 86400000);
                    const s = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
                    forecastDates.add(s);
                }
            }
        }

        let cellsHtml = '';

        // Previous month filler days
        for (let i = firstDayOfMonth - 1; i >= 0; i--) {
            const dayNum = daysInPrevMonth - i;
            cellsHtml += `
                <div class="calendar-day-cell other-month">
                    <span class="cal-day-num">${dayNum}</span>
                </div>
            `;
        }

        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            const isPeriod = periodDates.has(dateStr);
            const isForecast = !isPeriod && forecastDates.has(dateStr);

            let classes = ['calendar-day-cell'];
            if (isToday) classes.push('is-today');
            if (isPeriod) classes.push('is-period');
            if (isForecast) classes.push('is-forecast');

            cellsHtml += `
                <div class="${classes.join(' ')}" onclick="window.CycleTracker.onDateClicked('${dateStr}')" title="${isPeriod ? 'Recorded Period' : (isForecast ? 'Estimated Period' : 'Click to record')}">
                    <span class="cal-day-num">${day}</span>
                    <div class="cal-day-indicator">
                        ${isPeriod ? '<span class="dot-period" title="Recorded Period"></span>' : ''}
                        ${isForecast ? '<span class="dot-period" style="opacity: 0.5; border: 1px dashed var(--pink-primary);" title="Estimated Period"></span>' : ''}
                    </div>
                </div>
            `;
        }

        // Next month filler days to complete grid
        const totalRendered = firstDayOfMonth + daysInMonth;
        const remaining = (7 - (totalRendered % 7)) % 7;
        for (let i = 1; i <= remaining; i++) {
            cellsHtml += `
                <div class="calendar-day-cell other-month">
                    <span class="cal-day-num">${i}</span>
                </div>
            `;
        }

        return cellsHtml;
    },

    onDateClicked: function(dateStr) {
        const fmtDate = this.formatDateDisplay(dateStr);
        const existingRec = this.cycleRecords.find(r => r.start_date === dateStr);

        window.FemCareModal.confirm({
            title: `Log Entry for ${fmtDate}`,
            message: `What would you like to record for this date?`,
            confirmText: existingRec ? 'Edit Period Record' : '+ Log Period',
            secondaryText: '+ Log Symptom',
            cancelText: 'Cancel',
            icon: 'calendar',
            onConfirm: () => {
                this.openLogModal(dateStr, existingRec || null);
            },
            onSecondary: () => {
                if (window.SymptomsManager && window.SymptomsManager.openLogModal) {
                    window.SymptomsManager.openLogModal(dateStr);
                } else if (window.UI) {
                    window.UI.navigateTo('symptoms');
                }
            }
        });
    },


    generateHistoryListHtml: function() {
        if (this.cycleRecords.length === 0) {
            return `
                <div class="empty-state" style="padding: 30px 16px;">
                    <div style="width: 44px; height: 44px; border-radius: 12px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                    </div>
                    <h4 style="font-size: 15px; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">No cycle history recorded yet</h4>
                    <p class="text-xs text-secondary mb-3" style="max-width: 280px; text-align: center;">Log your periods to generate personalized cycle averages, phase tracking, and forecasts.</p>
                    <button class="btn btn-primary btn-sm" onclick="window.CycleTracker.openLogModal()">+ Log First Period</button>
                </div>
            `;
        }

        return this.cycleRecords.map(r => {
            const startFmt = this.formatDateDisplay(r.start_date);
            const endFmt = r.end_date ? this.formatDateDisplay(r.end_date) : 'Ongoing';
            const flowClass = `flow-${(r.flow || 'medium').toLowerCase().replace(' ', '-')}`;

            return `
                <div class="period-history-card">
                    <div class="ph-date-col">
                        <div class="ph-date-range">${startFmt} – ${endFmt}</div>
                        <div class="ph-meta-row">
                            <span class="flow-badge ${flowClass}">● ${r.flow || 'Medium'}</span>
                            <span>•</span>
                            <span style="font-weight: 600;">${r.duration_label || '5 days'}</span>
                            <span>•</span>
                            <span style="color: var(--text-muted);">${r.cycle_length_label || ''}</span>
                        </div>
                        ${r.notes ? `<p class="text-xs text-secondary mt-1" style="font-style: italic;">“${r.notes}”</p>` : ''}
                    </div>
                    <div class="ph-actions-col">
                        <button class="btn btn-secondary btn-sm" onclick="window.CycleTracker.openEditModal(${r.id})" title="Edit Period">
                            Edit
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="window.CycleTracker.confirmDeletePeriod(${r.id})" title="Delete Period">
                            Delete
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    },

    formatDateDisplay: function(isoStr) {
        if (!isoStr) return '';
        const parts = isoStr.split('-');
        if (parts.length !== 3) return isoStr;
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const mIdx = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        return `${months[mIdx]} ${String(day).padStart(2, '0')}, ${parts[0]}`;
    },

    // Modal & Inline Logger Handling (Log / Edit Period)
    openLogModal: function(recordOrPrefill = null, editRecord = null) {
        this.injectModalHtml();

        let record = null;
        let prefillDate = null;

        if (typeof recordOrPrefill === 'object' && recordOrPrefill !== null) {
            record = recordOrPrefill;
        } else if (typeof recordOrPrefill === 'string') {
            prefillDate = recordOrPrefill;
        }
        if (editRecord) {
            record = editRecord;
        }

        this.editingRecordId = record ? record.id : null;

        const modalTitle = document.getElementById('period-modal-title');
        const inlineTitle = document.getElementById('inline-period-title');

        const modalStart = document.getElementById('period-start-input');
        const inlineStart = document.getElementById('inline-period-start');

        const modalEnd = document.getElementById('period-end-input');
        const inlineEnd = document.getElementById('inline-period-end');

        const modalOngoing = document.getElementById('period-ongoing-check');
        const inlineOngoing = document.getElementById('inline-period-ongoing-check');

        const modalNotes = document.getElementById('period-notes-input');
        const inlineNotes = document.getElementById('inline-period-notes');

        const modalErr = document.getElementById('period-modal-error');
        const inlineErr = document.getElementById('inline-period-error');

        if (modalErr) modalErr.classList.add('hidden');
        if (inlineErr) inlineErr.classList.add('hidden');

        // Reset symptoms choice
        this.selectedPeriodSymptoms = new Set();
        if (record && record.symptoms) {
            record.symptoms.split(',').forEach(s => this.selectedPeriodSymptoms.add(s.trim()));
        }

        const todayIso = new Date().toISOString().split('T')[0];
        const isEdit = !!record;
        const titleText = isEdit ? 'Edit Period Record' : 'Log Period';

        if (modalTitle) modalTitle.textContent = titleText;
        if (inlineTitle) inlineTitle.textContent = titleText;

        const startDateVal = record ? (record.start_date || todayIso) : (prefillDate || todayIso);
        if (modalStart) modalStart.value = startDateVal;
        if (inlineStart) inlineStart.value = startDateVal;

        const isOngoing = record ? !record.end_date : true;
        if (modalOngoing) modalOngoing.checked = isOngoing;
        if (inlineOngoing) inlineOngoing.checked = isOngoing;

        const endDateVal = record ? (record.end_date || '') : '';
        if (modalEnd) modalEnd.value = endDateVal;
        if (inlineEnd) inlineEnd.value = endDateVal;

        this.toggleOngoingState(isOngoing);
        this.setFlowChoice(record ? (record.flow || 'Medium') : 'Medium');

        const notesVal = record ? (record.notes || '') : '';
        if (modalNotes) modalNotes.value = notesVal;
        if (inlineNotes) inlineNotes.value = notesVal;

        this.renderPeriodSymptomChips();

        // Reveal inline panel on cycle page with smooth scroll
        const inlinePanel = document.getElementById('inline-period-log-panel');
        if (inlinePanel) {
            inlinePanel.classList.remove('hidden');
            inlinePanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        // Also open modal as fallback
        window.UI.openModal('log-period-modal');
    },

    openEditModal: function(recordId) {
        const rec = this.cycleRecords.find(r => r.id === recordId);
        if (rec) {
            this.openLogModal(rec);
        }
    },

    toggleOngoingState: function(isOngoing) {
        ['period-end-input', 'inline-period-end'].forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                input.disabled = isOngoing;
                if (isOngoing) input.value = '';
            }
        });

        ['period-end-wrapper', 'inline-period-end-wrapper'].forEach(id => {
            const wrapper = document.getElementById(id);
            if (wrapper) {
                wrapper.style.opacity = isOngoing ? '0.4' : '1';
            }
        });
    },

    setFlowChoice: function(flow) {
        if (!flow) return;
        this.selectedFlow = flow;
        document.querySelectorAll('.flow-choice-btn').forEach(btn => {
            if (btn.getAttribute('data-flow') === flow) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    },

    togglePeriodSymptom: function(sym) {
        if (!this.selectedPeriodSymptoms) this.selectedPeriodSymptoms = new Set();
        if (this.selectedPeriodSymptoms.has(sym)) {
            this.selectedPeriodSymptoms.delete(sym);
        } else {
            this.selectedPeriodSymptoms.add(sym);
        }
        this.renderPeriodSymptomChips();
    },

    renderPeriodSymptomChips: function() {
        const containers = [
            document.getElementById('period-symptoms-chips'),
            document.getElementById('inline-period-symptoms-chips')
        ];

        const options = ['Cramps', 'Bloating', 'Headache', 'Fatigue', 'Back pain', 'Breast tenderness', 'Mood changes', 'Nausea'];
        let html = options.map(s => {
            const isSel = this.selectedPeriodSymptoms && this.selectedPeriodSymptoms.has(s);
            return `<button type="button" class="tag-btn ${isSel ? 'active' : ''}" onclick="window.CycleTracker.togglePeriodSymptom('${s}')" style="cursor: pointer; padding: 4px 10px; font-size: 11px;">${isSel ? '✓ ' : ''}${s}</button>`;
        }).join('');

        containers.forEach(c => {
            if (c) c.innerHTML = html;
        });
    },

    savePeriod: async function(event) {
        if (event) event.preventDefault();

        const startInput = document.getElementById('period-start-input') || document.getElementById('inline-period-start');
        const endInput = document.getElementById('period-end-input') || document.getElementById('inline-period-end');
        const ongoingCheck = document.getElementById('period-ongoing-check') || document.getElementById('inline-period-ongoing-check');
        const notesInput = document.getElementById('period-notes-input') || document.getElementById('inline-period-notes');
        const saveBtns = [
            document.getElementById('period-save-btn'),
            document.getElementById('inline-period-save-btn')
        ];

        const startDate = startInput ? startInput.value.trim() : '';
        const isOngoing = ongoingCheck ? ongoingCheck.checked : false;
        const endDate = isOngoing ? null : (endInput ? endInput.value.trim() : null);
        const activeFlowBtn = document.querySelector('.flow-choice-btn.active');
        const flow = activeFlowBtn ? activeFlowBtn.getAttribute('data-flow') : 'Medium';
        const notes = notesInput ? notesInput.value.trim() : '';
        const symptomsArr = Array.from(this.selectedPeriodSymptoms || []);

        if (!startDate) {
            this.showModalError('Please select a start date.');
            return;
        }

        if (endDate && endDate < startDate) {
            this.showModalError('End date cannot be earlier than start date.');
            return;
        }

        saveBtns.forEach(btn => {
            if (btn) {
                btn.disabled = true;
                btn.textContent = 'Saving Period...';
            }
        });

        try {
            const payload = {
                start_date: startDate,
                end_date: endDate,
                flow: flow,
                symptoms: symptomsArr,
                notes: notes
            };

            let res;
            if (this.editingRecordId) {
                res = await window.ApiClient.put(`/cycles/${this.editingRecordId}`, payload);
            } else {
                res = await window.ApiClient.post('/cycles', payload);
            }

            window.UI.closeModal('log-period-modal');
            const inlinePanel = document.getElementById('inline-period-log-panel');
            if (inlinePanel) inlinePanel.classList.add('hidden');

            window.UI.showToast(this.editingRecordId ? 'Period record updated.' : 'Period saved successfully!', 'success');

            // Dispatch global event so FemiAI, Symptoms, Reports, and Dashboard update
            document.dispatchEvent(new CustomEvent('femcare:dataUpdated', { detail: { type: 'cycle' } }));

            await this.render();
        } catch (err) {
            console.error('[CycleTracker] Save failed:', err);
            this.showModalError(err.error || err.message || 'Failed to save period record.');
        } finally {
            saveBtns.forEach(btn => {
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = 'Save Period';
                }
            });
        }
    },

    showModalError: function(msg) {
        ['period-modal-error', 'inline-period-error'].forEach(id => {
            const errEl = document.getElementById(id);
            if (errEl) {
                errEl.textContent = msg;
                errEl.classList.remove('hidden');
            }
        });
    },


    confirmDeletePeriod: function(recordId) {
        window.FemCareModal.confirm({
            title: 'Delete this period record?',
            message: 'This will update your cycle calculations, forecasts, and reports.',
            confirmText: 'Delete Record',
            cancelText: 'Cancel',
            danger: true,
            icon: 'trash',
            onConfirm: async () => {
                try {
                    await window.ApiClient.delete(`/cycles/${recordId}`);
                    window.UI.showToast('Period record deleted.', 'success');
                    document.dispatchEvent(new CustomEvent('femcare:dataUpdated', { detail: { type: 'cycle' } }));
                    await this.render();
                } catch (e) {
                    window.UI.showToast('Could not delete period record.', 'error');
                }
            }
        });
    },

    injectModalHtml: function() {
        if (document.getElementById('log-period-modal')) return;

        const modalDiv = document.createElement('div');
        modalDiv.id = 'log-period-modal';
        modalDiv.className = 'modal hidden';
        modalDiv.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h3 id="period-modal-title" style="font-size: 20px; font-weight: 800;">Log Period</h3>
                    <button class="icon-btn" onclick="window.UI.closeModal('log-period-modal')">✕</button>
                </div>
                
                <form id="period-log-form" onsubmit="window.CycleTracker.savePeriod(event)" style="padding-top: 10px;">
                    <div id="period-modal-error" class="hidden" style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); color: #EF4444; padding: 10px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; margin-bottom: 16px;"></div>

                    <div class="form-group mb-3">
                        <label class="form-label" for="period-start-input">Period Start Date *</label>
                        <input type="date" id="period-start-input" class="form-control" required style="padding: 10px 12px; border-radius: 10px;">
                    </div>

                    <label class="form-toggle-row mb-3">
                        <input type="checkbox" id="period-ongoing-check" onchange="window.CycleTracker.toggleOngoingState(this.checked)">
                        <span style="font-weight: 600; font-size: 13px;">Period is currently ongoing</span>
                    </label>

                    <div class="form-group mb-3" id="period-end-wrapper">
                        <label class="form-label" for="period-end-input">Period End Date (Optional)</label>
                        <input type="date" id="period-end-input" class="form-control" style="padding: 10px 12px; border-radius: 10px;">
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Flow Intensity</label>
                        <div class="flow-selector-group">
                            <button type="button" class="flow-choice-btn" data-flow="Light" onclick="window.CycleTracker.setFlowChoice('Light')">Light</button>
                            <button type="button" class="flow-choice-btn active" data-flow="Medium" onclick="window.CycleTracker.setFlowChoice('Medium')">Medium</button>
                            <button type="button" class="flow-choice-btn" data-flow="Heavy" onclick="window.CycleTracker.setFlowChoice('Heavy')">Heavy</button>
                            <button type="button" class="flow-choice-btn" data-flow="Very Heavy" onclick="window.CycleTracker.setFlowChoice('Very Heavy')">Very Heavy</button>
                        </div>
                    </div>

                    <div class="form-group mb-3">
                        <label class="form-label">Associated Symptoms (Optional)</label>
                        <div id="period-symptoms-chips" style="display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 0;"></div>
                    </div>

                    <div class="form-group mb-4">
                        <label class="form-label" for="period-notes-input">Notes / Observations (Optional)</label>
                        <textarea id="period-notes-input" class="form-control" rows="2" placeholder="e.g. Mild cramps on day 1, standard flow" style="border-radius: 10px; resize: vertical;"></textarea>
                    </div>

                    <div class="modal-actions" style="display: flex; gap: 10px; justify-content: flex-end;">
                        <button type="button" class="btn btn-secondary" onclick="window.UI.closeModal('log-period-modal')">Cancel</button>
                        <button type="submit" id="period-save-btn" class="btn btn-primary" style="padding: 10px 22px;">Save Period</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modalDiv);
    }

};

// Global shortcuts & Click Delegation for Log Period Buttons
window.openLogModal = function(record = null) {
    if (window.CycleTracker) window.CycleTracker.openLogModal(record);
};

window.logPeriod = function() {
    if (window.CycleTracker) window.CycleTracker.openLogModal();
};

document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, .btn, [data-action="log-period"]');
    if (btn && btn.textContent && btn.textContent.toLowerCase().includes('log period')) {
        // Prevent default navigation if needed and open period log modal cleanly
        e.preventDefault();
        window.openLogModal();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    if (window.CycleTracker) window.CycleTracker.injectModalHtml();
});

