// FemCare Nutrition & Hydration Controller (REST API Integrated)

window.NutritionTracker = {
    editingMealId: null,

    init: function() {
        this.render();
        document.addEventListener('femcare:nutritionUpdated', () => this.render());
    },

    fetchNutrition: async function() {
        if (!window.ApiClient) return { total_calories: 0, total_water_ml: 0, meals: [] };
        try {
            return await window.ApiClient.get('/nutrition/today');
        } catch (e) {
            console.warn('[Nutrition] Error fetching data:', e);
            return { total_calories: 0, total_water_ml: 0, meals: [] };
        }
    },

    render: async function() {
        const container = document.getElementById('nutrition');
        if (!container) return;

        const data = await this.fetchNutrition();
        const waterMl = data.total_water_ml || 0;
        const waterGoal = data.water_goal_ml || 2500;
        const waterPercent = Math.min(100, Math.round((waterMl / waterGoal) * 100));

        let html = `
            <div class="page-header flex-between mb-4" style="align-items: flex-start;">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--blue-soft); color: var(--blue-deep);">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"></path><path d="M7 2v20"></path><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"></path></svg>
                        </span>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.4px;">Nutrition & Hydration</h2>
                    </div>
                    <p class="text-sm text-secondary" style="max-width: 680px;">
                        Track anti-inflammatory nourishment, fluid intake, and micronutrient balance across your cycle chapters.
                    </p>
                </div>
                <button class="btn btn-primary" onclick="window.NutritionTracker.openMealModal()">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    <span>Log Meal</span>
                </button>
            </div>

            <!-- Hydration & Calorie Summary Row -->
            <div class="two-col-layout mb-4">
                
                <!-- Water Tracker Card -->
                <div class="card-panel" style="background: linear-gradient(135deg, rgba(230, 247, 253, 0.6) 0%, #FFFFFF 100%); border-color: var(--blue-primary);">
                    <div class="flex-between mb-3">
                        <div class="flex-gap" style="align-items: center;">
                            <div style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; background: var(--blue-soft); color: var(--blue-deep); font-size: 20px;">
                                💧
                            </div>
                            <div>
                                <h3 style="font-size: 16px; font-weight: 800;">Daily Hydration</h3>
                                <span class="text-xs text-muted">Target: ${waterGoal.toLocaleString()} ml</span>
                            </div>
                        </div>
                        <span style="font-size: 24px; font-weight: 800; color: var(--blue-deep);">${waterMl.toLocaleString()} <small style="font-size: 13px; font-weight: 600; color: var(--text-secondary);">ml</small></span>
                    </div>

                    <!-- Animated Water Progress Bar -->
                    <div style="width: 100%; height: 16px; background: rgba(190, 232, 247, 0.45); border-radius: 8px; overflow: hidden; margin-bottom: 16px;">
                        <div style="width: ${waterPercent}%; height: 100%; background: linear-gradient(90deg, var(--blue-accent), var(--blue-deep)); border-radius: 8px; transition: width 0.5s cubic-bezier(0.22, 1, 0.36, 1);"></div>
                    </div>
                    
                    <div class="flex-between flex-wrap" style="gap: 12px;">
                        <span class="text-sm" style="font-weight: 700; color: var(--blue-deep);">${waterPercent}% of Daily Goal</span>
                        <div class="flex-gap">
                            <button class="btn btn-secondary btn-sm" onclick="window.NutritionTracker.addWater(250)">+250 ml</button>
                            <button class="btn btn-secondary btn-sm" onclick="window.NutritionTracker.addWater(500)">+500 ml</button>
                            <button class="btn btn-secondary btn-sm" onclick="window.NutritionTracker.openCustomWater()">Custom</button>
                        </div>
                    </div>
                </div>

                <!-- Daily Energy & Micronutrient Balance -->
                <div class="card-panel" style="background: linear-gradient(135deg, rgba(251, 225, 234, 0.5) 0%, #FFFFFF 100%); border-color: var(--pink-primary);">
                    <div class="flex-between mb-3">
                        <div class="flex-gap" style="align-items: center;">
                            <div style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; background: var(--pink-soft); color: var(--pink-deep); font-size: 20px;">
                                🥑
                            </div>
                            <div>
                                <h3 style="font-size: 16px; font-weight: 800;">Energy & Meals</h3>
                                <span class="text-xs text-muted">${data.meals ? data.meals.length : 0} meals logged today</span>
                            </div>
                        </div>
                        <span style="font-size: 24px; font-weight: 800; color: var(--pink-deep);">${data.total_calories || 0} <small style="font-size: 13px; font-weight: 600; color: var(--text-secondary);">kcal</small></span>
                    </div>
                    <p class="text-sm text-secondary mb-3">Micronutrient & hormone-supportive intake recommended for current follicular phase.</p>
                    <div class="flex-gap flex-wrap">
                        <span class="tag-btn active" style="font-size: 11.5px; padding: 4px 10px;">Balanced Protein</span>
                        <span class="tag-btn active" style="font-size: 11.5px; padding: 4px 10px;">Complex Carbs</span>
                        <span class="tag-btn active" style="font-size: 11.5px; padding: 4px 10px;">Omega-3s</span>
                    </div>
                </div>
            </div>

            <!-- Meals Log Section -->
            <div class="card-panel">
                <div class="flex-between mb-4">
                    <div>
                        <h3 style="font-size: 17px; font-weight: 800;">Today's Meal Log</h3>
                        <span class="text-xs text-muted">Evidence-based hormone-supportive meals</span>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="window.NutritionTracker.openMealModal()">
                        + Add Meal
                    </button>
                </div>
        `;

        if (!data.meals || data.meals.length === 0) {
            html += `
                <div style="text-align: center; padding: 36px 20px;">
                    <div style="width: 56px; height: 56px; border-radius: 18px; background: var(--pink-soft); color: var(--pink-deep); display: flex; align-items: center; justify-content: center; margin: 0 auto 12px auto;">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"></path><path d="M7 2v20"></path><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"></path></svg>
                    </div>
                    <h4 style="font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">No meals logged today</h4>
                    <p class="text-sm text-secondary mb-3">Add your meals to understand your daily nutrition pattern and energy balance.</p>
                    <button class="btn btn-primary btn-sm" onclick="window.NutritionTracker.openMealModal()">Log Your First Meal</button>
                </div>
            `;
        } else {
            html += `<div style="display: flex; flex-direction: column; gap: 10px;">`;
            data.meals.forEach(m => {
                const dateObj = new Date(m.timestamp);
                const timeStr = dateObj.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
                
                html += `
                    <div class="flex-between" style="padding: 14px 18px; background: var(--bg-main); border-radius: 14px; border: 1px solid var(--border-color); transition: all 0.2s ease;">
                        <div class="flex-gap" style="align-items: center;">
                            <span class="tag-btn active" style="padding: 4px 10px; font-size: 11px; cursor: default;">${m.meal_type}</span>
                            <div>
                                <strong style="font-size: 14.5px; color: var(--text-main);">${m.food}</strong>
                                <span class="text-xs text-muted" style="display: block; margin-top: 2px;">
                                    ${m.quantity || '1 serving'} · ${timeStr} ${m.notes ? `· <em style="color: var(--text-secondary);">${m.notes}</em>` : ''}
                                </span>
                            </div>
                        </div>
                        <div class="flex-gap" style="align-items: center; gap: 14px;">
                            <strong style="font-size: 14.5px; color: var(--pink-deep);">${m.calories} kcal</strong>
                            <div class="flex-gap" style="gap: 4px;">
                                <button class="icon-btn" title="Edit meal" onclick="window.NutritionTracker.openMealModal(${JSON.stringify(m).replace(/"/g, '&quot;')})">
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                                </button>
                                <button class="icon-btn" title="Delete meal" onclick="window.NutritionTracker.deleteMeal(${m.id})">
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
        }

        html += `</div>`;
        container.innerHTML = html;
    },

    addWater: async function(amountMl) {
        try {
            await window.ApiClient.post('/nutrition/water', { amount_ml: amountMl });
            if (window.UI) window.UI.showToast(`Logged +${amountMl}ml hydration.`, 'info');
            this.render();
            document.dispatchEvent(new CustomEvent('femcare:nutritionUpdated'));
        } catch (err) {
            if (window.UI) window.UI.showToast('Failed to log water.', 'error');
        }
    },

    openCustomWater: function() {
        window.FemCareModal.promptCustomWater({
            onSave: (amount) => this.addWater(amount)
        });
    },

    openMealModal: function(meal = null) {
        this.editingMealId = meal ? meal.id : null;
        const modal = document.getElementById('add-meal-modal');
        if (!modal) return;

        const titleEl = document.getElementById('meal-modal-title');
        const typeSelect = document.getElementById('meal-type-select');
        const foodInput = document.getElementById('meal-food-input');
        const qtyInput = document.getElementById('meal-qty-input');
        const calInput = document.getElementById('meal-cal-input');
        const notesInput = document.getElementById('meal-notes-input');

        if (titleEl) titleEl.textContent = meal ? 'Edit Meal Entry' : 'Log Meal';
        if (typeSelect) typeSelect.value = meal ? meal.meal_type : 'Breakfast';
        if (foodInput) foodInput.value = meal ? meal.food : '';
        if (qtyInput) qtyInput.value = meal ? meal.quantity : '1 serving';
        if (calInput) calInput.value = meal ? meal.calories : 320;
        if (notesInput) notesInput.value = meal ? (meal.notes || '') : '';

        window.UI.openModal('add-meal-modal');
    },

    saveMealFromModal: async function() {
        const typeSelect = document.getElementById('meal-type-select');
        const foodInput = document.getElementById('meal-food-input');
        const qtyInput = document.getElementById('meal-qty-input');
        const calInput = document.getElementById('meal-cal-input');
        const notesInput = document.getElementById('meal-notes-input');

        const mealType = typeSelect ? typeSelect.value : 'Breakfast';
        const food = foodInput ? foodInput.value.trim() : '';
        const quantity = qtyInput ? qtyInput.value.trim() : '1 serving';
        const calories = parseInt(calInput ? calInput.value : 300) || 300;
        const notes = notesInput ? notesInput.value.trim() : '';

        if (!food) {
            if (window.UI) window.UI.showToast('Please enter a food description.', 'warning');
            return;
        }

        try {
            if (this.editingMealId) {
                await window.ApiClient.put(`/nutrition/meals/${this.editingMealId}`, {
                    meal_type: mealType,
                    food,
                    quantity,
                    calories,
                    notes
                });
                if (window.UI) window.UI.showToast('Meal updated.', 'success');
            } else {
                await window.ApiClient.post('/nutrition/meals', {
                    meal_type: mealType,
                    food,
                    quantity,
                    calories,
                    notes
                });
                if (window.UI) window.UI.showToast('Meal logged successfully.', 'success');
            }

            window.UI.closeModal('add-meal-modal');
            this.render();
            document.dispatchEvent(new CustomEvent('femcare:nutritionUpdated'));
        } catch (err) {
            if (window.UI) window.UI.showToast('Could not save meal record.', 'error');
        }
    },

    deleteMeal: function(mealId) {
        window.FemCareModal.confirm({
            title: 'Delete Meal Record?',
            message: 'Are you sure you want to remove this meal entry from your daily nutrition history?',
            confirmText: 'Delete Meal',
            cancelText: 'Cancel',
            danger: true,
            icon: 'trash',
            onConfirm: async () => {
                try {
                    await window.ApiClient.delete(`/nutrition/meals/${mealId}`);
                    if (window.UI) window.UI.showToast('Meal record removed.', 'info');
                    this.render();
                    document.dispatchEvent(new CustomEvent('femcare:nutritionUpdated'));
                } catch (err) {
                    if (window.UI) window.UI.showToast('Failed to delete meal.', 'error');
                }
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.NutritionTracker.init();
});
