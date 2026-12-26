// FemCare UI Components: Toasts, Modals, ConfirmDialogs & Interactive Dialogs

window.UI = {
    toastContainer: null,
    activeToasts: new Set(),

    init: function() {
        if (!document.getElementById('toast-container')) {
            this.toastContainer = document.createElement('div');
            this.toastContainer.id = 'toast-container';
            this.toastContainer.style.cssText = `
                position: fixed;
                bottom: 84px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 99999;
                display: flex;
                flex-direction: column;
                gap: 8px;
                pointer-events: none;
            `;
            document.body.appendChild(this.toastContainer);
        } else {
            this.toastContainer = document.getElementById('toast-container');
        }

        // Global Modal Event Listeners
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target.id);
            }
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const openModals = document.querySelectorAll('.modal:not(.hidden)');
                openModals.forEach(m => this.closeModal(m.id));
                const customModals = document.querySelectorAll('.femcare-dialog-overlay');
                customModals.forEach(m => m.remove());
            }
        });
    },

    showToast: function(message, type = 'info', duration = 3000) {
        if (!this.toastContainer) this.init();

        if (this.activeToasts.has(message)) {
            return;
        }

        // DOM Deduplication check: Do not create duplicate toasts if identical text is already displayed
        const existingMessages = Array.from(this.toastContainer.children).map(el => el.textContent.trim());
        if (existingMessages.some(txt => txt.includes(message.trim()) || message.trim().includes(txt))) {
            return;
        }

        this.activeToasts.add(message);
        setTimeout(() => this.activeToasts.delete(message), 3500);

        while (this.toastContainer.children.length >= 2) {
            this.toastContainer.removeChild(this.toastContainer.firstChild);
        }

        const toast = document.createElement('div');
        toast.className = `femcare-toast toast-${type}`;
        
        let iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
        
        if (type === 'success') {
            iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        } else if (type === 'error') {
            iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
        } else if (type === 'warning') {
            iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
        }

        toast.innerHTML = `
            <span class="toast-icon">${iconSvg}</span>
            <span class="toast-text">${message}</span>
        `;

        this.toastContainer.appendChild(toast);

        requestAnimationFrame(() => {
            toast.classList.add('visible');
        });

        setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 250);
        }, duration);
    },

    openModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
        } else {
            console.warn(`Modal ${modalId} not found.`);
        }
    },

    closeModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    },


    navigateTo: function(targetId) {
        if (window.navigateToRoute) {
            window.navigateToRoute(targetId);
        } else {
            console.warn(`navigateToRoute missing for ${targetId}`);
        }
    }
};

window.navigateTo = function(targetId) {
    if (window.navigateToRoute) window.navigateToRoute(targetId);
};


// Reusable FemCare Modal / Confirm Dialog System (Zero browser native popups)
window.FemCareModal = {
    confirm: function(options) {
        const {
            title = 'Confirm Action',
            message = 'Are you sure you want to proceed?',
            confirmText = 'Confirm',
            cancelText = 'Cancel',
            secondaryText = null,
            danger = false,
            icon = danger ? 'trash' : 'help',
            onConfirm = () => {},
            onSecondary = () => {},
            onCancel = () => {}
        } = options;

        const overlay = document.createElement('div');
        overlay.className = 'femcare-dialog-overlay';

        let iconSvg = '';
        if (icon === 'trash') {
            iconSvg = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>';
        } else if (icon === 'warning') {
            iconSvg = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
        } else if (icon === 'calendar') {
            iconSvg = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#C96C89" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
        } else {
            iconSvg = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4DA7C7" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
        }

        const iconBg = danger ? 'rgba(239, 68, 68, 0.12)' : 'var(--pink-soft)';

        overlay.innerHTML = `
            <div class="femcare-dialog-card">
                <div class="femcare-dialog-icon" style="background: ${iconBg};">
                    ${iconSvg}
                </div>
                <h3 class="femcare-dialog-title">${title}</h3>
                <p class="femcare-dialog-message">${message}</p>
                <div class="femcare-dialog-actions" style="display: flex; flex-direction: column; gap: 8px; width: 100%;">
                    <button class="btn ${danger ? 'btn-danger' : 'btn-primary'} femcare-dialog-confirm" style="width: 100%; justify-content: center;">${confirmText}</button>
                    ${secondaryText ? `<button class="btn btn-secondary femcare-dialog-secondary" style="width: 100%; justify-content: center;">${secondaryText}</button>` : ''}
                    <button class="btn btn-secondary femcare-dialog-cancel" style="width: 100%; justify-content: center;">${cancelText}</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const close = () => {
            overlay.classList.add('closing');
            setTimeout(() => overlay.remove(), 200);
        };

        const confirmBtn = overlay.querySelector('.femcare-dialog-confirm');
        const cancelBtn = overlay.querySelector('.femcare-dialog-cancel');
        const secBtn = overlay.querySelector('.femcare-dialog-secondary');

        if (confirmBtn) {
            confirmBtn.onclick = () => {
                close();
                onConfirm();
            };
        }

        if (secBtn) {
            secBtn.onclick = () => {
                close();
                onSecondary();
            };
        }

        if (cancelBtn) {
            cancelBtn.onclick = () => {
                close();
                onCancel();
            };
        }

        overlay.onclick = (e) => {
            if (e.target === overlay) {
                close();
                onCancel();
            }
        };

        requestAnimationFrame(() => overlay.classList.add('visible'));
    },


    promptCustomWater: function(options) {
        const { onSave = () => {} } = options || {};
        const overlay = document.createElement('div');
        overlay.className = 'femcare-dialog-overlay';

        overlay.innerHTML = `
            <div class="femcare-dialog-card" style="max-width: 380px;">
                <div class="femcare-dialog-icon" style="background: var(--blue-soft);">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4DA7C7" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg>
                </div>
                <h3 class="femcare-dialog-title">Log Custom Hydration</h3>
                <p class="femcare-dialog-message">Enter the water amount in milliliters (ml):</p>
                <div class="form-group" style="margin: 16px 0;">
                    <div style="position: relative;">
                        <input type="number" id="custom-water-input" class="form-control" placeholder="e.g. 350" min="50" max="2500" step="50" value="350" style="padding-right: 48px; font-size: 16px; font-weight: 700; text-align: center;">
                        <span style="position: absolute; right: 14px; top: 10px; font-weight: 700; color: var(--text-muted); font-size: 13px;">ml</span>
                    </div>
                </div>
                <div class="femcare-dialog-actions">
                    <button class="btn btn-secondary femcare-dialog-cancel">Cancel</button>
                    <button class="btn btn-primary femcare-dialog-confirm">Save Water</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const close = () => {
            overlay.classList.add('closing');
            setTimeout(() => overlay.remove(), 200);
        };

        overlay.querySelector('.femcare-dialog-cancel').onclick = close;

        overlay.querySelector('.femcare-dialog-confirm').onclick = () => {
            const input = document.getElementById('custom-water-input');
            const val = parseInt(input ? input.value : 0);
            if (!val || val <= 0) {
                if (window.UI) window.UI.showToast('Please enter a valid positive water amount.', 'warning');
                return;
            }
            close();
            onSave(val);
        };

        overlay.onclick = (e) => {
            if (e.target === overlay) close();
        };

        requestAnimationFrame(() => {
            overlay.classList.add('visible');
            const inp = document.getElementById('custom-water-input');
            if (inp) { inp.focus(); inp.select(); }
        });
    },

    confirmPregnancySupport: function(options) {
        const { currentStatus = false, onConfirm = () => {} } = options || {};
        const isCurrentlyActive = currentStatus === true;

        this.confirm({
            title: isCurrentlyActive ? 'Disable Pregnancy Support Mode?' : 'Enable Pregnancy Support Mode?',
            message: isCurrentlyActive 
                ? 'Your tracking will return to the standard menstrual/reproductive life stage baseline.'
                : 'Pregnancy Support Mode personalizes appropriate wellness tracking and trimester milestones after user voluntary confirmation.<br><br><small style="color: var(--text-muted);">Note: FemCare cannot confirm pregnancy using wearable data.</small>',
            confirmText: isCurrentlyActive ? 'Disable Mode' : 'Enable Mode',
            cancelText: 'Cancel',
            danger: isCurrentlyActive,
            icon: isCurrentlyActive ? 'warning' : 'help',
            onConfirm
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.UI.init();
});
