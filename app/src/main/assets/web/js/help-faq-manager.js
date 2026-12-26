/**
 * FemCare — Help / FAQ & Privacy Manager
 * help-faq-manager.js
 * 
 * Manages FAQ search filtering, preference toggle interactions with inline saved indicators,
 * and contextual help filtering.
 */

(function () {
    'use strict';

    class HelpFAQManager {
        constructor() {
            document.addEventListener('DOMContentLoaded', () => this.init());
        }

        init() {
            this.bindFAQSearch();
            this.bindPrivacyToggles();
        }

        bindFAQSearch() {
            const searchInput = document.getElementById('faq-search-input');
            if (!searchInput) return;

            searchInput.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase().trim();
                const faqItems = document.querySelectorAll('#help .faq-item');
                let matchCount = 0;

                faqItems.forEach(item => {
                    const qText = item.querySelector('.faq-question')?.textContent.toLowerCase() || '';
                    const aText = item.querySelector('.faq-answer')?.textContent.toLowerCase() || '';
                    const matches = qText.includes(query) || aText.includes(query);

                    if (matches || query === '') {
                        item.style.display = 'block';
                        item.style.opacity = '1';
                        item.style.transform = 'translateY(0)';
                        matchCount++;
                    } else {
                        item.style.display = 'none';
                        item.style.opacity = '0';
                    }
                });

                const noResultsEl = document.getElementById('faq-no-results');
                if (noResultsEl) {
                    noResultsEl.style.display = (matchCount === 0 && query !== '') ? 'block' : 'none';
                }
            });
        }

        bindPrivacyToggles() {
            document.querySelectorAll('.privacy-toggle-input').forEach(input => {
                input.addEventListener('change', (e) => {
                    const targetId = e.target.id;
                    const indicator = document.getElementById(`${targetId}-saved`);
                    if (indicator) {
                        indicator.style.opacity = '1';
                        indicator.style.transform = 'scale(1)';
                        setTimeout(() => {
                            indicator.style.opacity = '0';
                            indicator.style.transform = 'scale(0.85)';
                        }, 2200);
                    }
                    if (window.UI) window.UI.showToast('Privacy preference updated ✓', 'success');
                });
            });
        }

        filterByCategory(category) {
            const searchInput = document.getElementById('faq-search-input');
            if (searchInput) {
                searchInput.value = category;
                searchInput.dispatchEvent(new Event('input'));
            }
        }
    }

    window.HelpFAQManager = new HelpFAQManager();
})();
