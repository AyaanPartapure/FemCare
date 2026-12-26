// FemCare Personalized Health & Wellness Recommendations Engine

window.RecommendationsManager = {
    activeWhyModalId: null,

    init: function() {
        this.render();
        document.addEventListener('femcare:symptomSaved', () => this.render());
        document.addEventListener('femcare:dataUpdated', () => this.render());
        document.addEventListener('femcare:sessionCompleted', () => this.render());
    },

    fetchRecommendations: async function() {
        if (!window.ApiClient) return null;
        if (!window.AuthManager || !window.AuthManager.currentUser) return null;
        try {
            const res = await window.ApiClient.get('/recommendations');
            return res;
        } catch (e) {
            console.warn('[Recommendations] Fetch note:', e);
            return null;
        }
    },

    render: async function() {
        const container = document.getElementById('recommendations') || document.getElementById('recommendations-container') || document.getElementById('wellness-recommendations-container');
        if (!container) return;

        const data = await this.fetchRecommendations();
        if (!data || !data.recommendations) {
            container.innerHTML = `
                <div class="card-panel empty-state" style="padding: 48px; text-align: center;">
                    <p class="text-secondary">Unable to load recommendations. Please check connection.</p>
                </div>
            `;
            return;
        }

        const recs = data.recommendations;

        // If this is the stress & sleep recommendations container, render the video playlist view
        if (container.id === 'recommendations-container') {
            await this.renderInContainer(container);
            return;
        }

        let html = `
            <div class="page-header flex-between mb-4" style="flex-wrap: wrap; gap: 16px;">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                        <span style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--pink-soft); color: var(--pink-deep);">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>
                        </span>
                        <h2 style="font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">Personalized Wellness Guidance</h2>
                    </div>
                    <p class="text-sm text-secondary" style="max-width: 720px;">
                        Dynamically calibrated from your user-confirmed symptoms, cycle timeline, life stage and wearable physiological trends.
                    </p>
                </div>
                <button class="btn btn-secondary btn-sm" onclick="window.RecommendationsManager.render()">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                    Refresh Guidance
                </button>
            </div>

            <!-- Today's Personalized Plan Top Hero Banner -->
            <div class="card-panel mb-4" style="background: linear-gradient(135deg, rgba(244, 175, 195, 0.22) 0%, rgba(190, 232, 247, 0.3) 100%); border: 1px solid var(--pink-primary); border-radius: 24px; padding: 24px 28px;">
                <div class="flex-between flex-wrap" style="gap: 16px;">
                    <div>
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                            <span class="data-badge" style="background: var(--pink-deep); color: white; font-weight: 800; font-size: 11px;">TODAY'S PRIORITIZED PLAN</span>
                            <span class="text-xs text-muted">Life Stage: <strong>${data.user_life_stage || 'Reproductive Years'}</strong></span>
                        </div>
                        <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin-bottom: 6px;">${data.plan_title || "Today's Wellness Roadmap"}</h3>
                        <p class="text-sm text-secondary" style="margin-bottom: 12px;">
                            Based on: <strong>${data.plan_subtitle || 'User Symptoms + Cycle Context'}</strong>
                        </p>
                        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                            ${(data.top_actions || []).map((act, i) => `
                                <span class="tag-btn" style="background: white; border-color: var(--border-color); font-size: 12px; font-weight: 600;">
                                    ${i + 1}. ${act}
                                </span>
                            `).join('')}
                        </div>
                    </div>

                    <div style="text-align: right; display: flex; flex-direction: column; justify-content: center;">
                        <button class="btn btn-primary" onclick="window.SymptomsManager.openLogModal()">
                            + Log Symptom
                        </button>
                    </div>
                </div>
            </div>

            <!-- Dynamic Recommendation Cards Grid -->
            <div class="recommendations-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 20px;">
                ${recs.map(r => this.renderRecommendationCard(r)).join('')}
            </div>
        `;

        container.innerHTML = html;

        // Also update dashboard preview widget if dashboard is visible
        this.updateDashboardPreview(recs);
    },

    renderInContainer: async function(targetContainer) {
        if (!targetContainer) return;
        // Prefer a lightweight video-only endpoint to reduce payload and ensure consistent video rendering
        let videosPayload = null;
        try {
            if (window.ApiClient) {
                videosPayload = await window.ApiClient.get('/recommendations/videos');
            }
        } catch (e) {
            console.warn('[Recommendations] /videos endpoint failed, falling back to full recommendations', e);
            const data = await this.fetchRecommendations();
            videosPayload = data ? { video_resources: (data.recommendations || []).find(r => r.video_resources)?.video_resources } : null;
        }

        const recs = videosPayload ? [{ video_resources: videosPayload.video_resources || [] }] : [];

        // Render a best-fit wellness video list if the container is within wellness or the stress-sleep recommendations area
        if (targetContainer.id === 'wellness-recommendations-container' || targetContainer.id === 'recommendations-container') {
            const videoRec = recs.find(r => r.video_resources && r.video_resources.length);
            if (!videoRec) {
                targetContainer.innerHTML = `
                    <div class="card-panel" style="padding: 20px; border-radius: 18px; background: var(--bg-card);">
                        <p class="text-sm text-secondary" style="margin: 0;">No wellness video recommendations are available at this time.</p>
                    </div>
                `;
                return;
            }

            targetContainer.innerHTML = `
                <div class="card-panel" style="padding: 20px; border-radius: 18px; background: linear-gradient(135deg, rgba(249, 250, 251, 0.95), rgba(236, 246, 255, 0.95)); border: 1px solid rgba(96,165,250,0.24);">
                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; margin-bottom: 18px;">
                        <div>
                            <h3 style="font-size: 20px; font-weight: 800; color: var(--text-main); margin: 0 0 6px;">Wellness Video Playlist</h3>
                            <p class="text-sm text-secondary" style="margin: 0; line-height: 1.6;">Best suited resources for stress, sleep and cycle resilience with easy tap-to-open links.</p>
                        </div>
                        <span class="tag-btn active" style="font-size: 11px;">Video Series</span>
                    </div>
                    <div style="display: grid; gap: 14px;">
                        ${videoRec.video_resources.map(v => `
                            <a href="${v.url}" target="_blank" rel="noopener noreferrer" style="display: block; text-decoration: none;">
                                <div style="padding: 18px 20px; border-radius: 20px; background: linear-gradient(135deg, rgba(248, 250, 252, 1), rgba(219, 234, 254, 0.9)); border: 1px solid rgba(148, 163, 184, 0.22); transition: transform 0.2s ease, box-shadow 0.2s ease;">
                                    <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;">
                                        <div style="flex: 1; min-width: 0;">
                                            <div style="font-size: 15px; font-weight: 800; color: var(--text-main); margin-bottom: 6px; line-height: 1.35;">${v.title || `Video ${v.id}`}</div>
                                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--text-secondary); font-size: 12px; line-height: 1.5;">
                                                <span style="display: inline-flex; align-items: center; gap: 6px;">
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 8l6 4-6 4V8z"></path><rect x="3" y="5" width="18" height="14" rx="3"></rect></svg>
                                                    Watch on YouTube
                                                </span>
                                                <span style="opacity: 0.75; overflow-wrap: anywhere;">${v.url}</span>
                                            </div>
                                        </div>
                                        <span class="data-badge" style="background: rgba(59, 130, 246, 0.12); color: #2563EB; font-size: 11px; padding: 8px 10px; border-radius: 999px;">YouTube</span>
                                    </div>
                                </div>
                            </a>
                        `).join('')}
                    </div>
                </div>
            `;
            return;
        }

        let html = `
            <div style="margin-top: 36px; border-top: 2px dashed var(--border-color); padding-top: 28px;">
                <div class="flex-between mb-3 flex-wrap" style="gap: 12px;">
                    <div>
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                            <span style="font-size: 20px;">💡</span>
                            <h3 style="font-size: 22px; font-weight: 800; color: var(--text-main);">Personalized Guidance</h3>
                        </div>
                        <p class="text-sm text-secondary">Based on your confirmed symptoms and available FemCare health context.</p>
                    </div>
                    <span class="data-badge" style="background: var(--pink-soft); color: var(--pink-deep); font-weight: 700; font-size: 11px;">● Calibrated Live</span>
                </div>
                <div class="recommendations-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px;">
                    ${recs.map(r => this.renderRecommendationCard(r)).join('')}
                </div>
            </div>
        `;
        targetContainer.innerHTML = html;
    },


    renderRecommendationCard: function(r) {
        const isProfessional = r.level === 'Consider Professional Guidance';
        const isCompleted = r.is_completed;
        const feedback = r.user_feedback;

        return `
            <div class="card-panel recommendation-card-item" id="rec-card-${r.id}" style="padding: 24px; border-radius: 20px; display: flex; flex-direction: column; justify-content: space-between; border: 1px solid ${isProfessional ? 'rgba(239, 68, 68, 0.4)' : 'var(--border-color)'}; background: ${isProfessional ? 'linear-gradient(180deg, #FFFFFF 0%, rgba(254, 242, 242, 0.5) 100%)' : 'var(--bg-card)'};">
                <div>
                    <div class="flex-between mb-2" style="align-items: flex-start; gap: 8px;">
                        <span class="data-badge" style="font-size: 11px; font-weight: 700; ${isProfessional ? 'background: rgba(239, 68, 68, 0.15); color: #DC2626;' : (r.level === 'Worth Monitoring' ? 'background: var(--blue-soft); color: var(--blue-deep);' : 'background: var(--pink-soft); color: var(--pink-deep);')}">
                            ${r.level || 'Suggested'}
                        </span>
                        <span class="text-xs text-muted" style="font-weight: 600;">${r.category}</span>
                    </div>

                    <h4 style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-bottom: 8px; line-height: 1.35;">
                        ${r.title}
                    </h4>

                    <p class="text-sm text-secondary mb-3" style="line-height: 1.55;">
                        ${r.summary}
                    </p>

                    <!-- Reason Tag Box -->
                    <div style="background: var(--bg-main); padding: 10px 14px; border-radius: 12px; margin-bottom: 16px; border: 1px solid var(--border-color);">
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                            <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Why Recommended?</span>
                            <button type="button" class="btn btn-ghost btn-sm" style="font-size: 11px; padding: 0; color: var(--pink-deep); height: auto;" onclick="window.RecommendationsManager.openWhyModal('${r.id}')">
                                View Data Sources ▾
                            </button>
                        </div>
                        <p style="font-size: 12px; color: var(--text-main); margin: 0; line-height: 1.4;">
                            ${r.reason}
                        </p>
                    </div>

                    <!-- Expandable Data Sources Detail Container -->
                    <div id="why-detail-${r.id}" class="hidden" style="background: white; border: 1px solid var(--border-color); border-radius: 12px; padding: 12px; margin-bottom: 14px; font-size: 12px;">
                        <strong style="color: var(--text-main); display: block; margin-bottom: 6px;">Inputs Considered:</strong>
                        <ul style="margin: 0 0 10px 18px; padding: 0; color: var(--text-secondary);">
                            ${(r.inputs_considered || []).map(inp => `<li style="margin-bottom: 3px;">${inp}</li>`).join('')}
                        </ul>
                        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;">
                            ${(r.sources || []).map(src => `<span class="tag-btn" style="font-size: 10px; padding: 2px 6px;">[${src}]</span>`).join('')}
                        </div>
                        ${r.video_resources && r.video_resources.length ? `
                            <div style="background: rgba(249, 244, 247, 0.9); padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(219, 39, 119, 0.12); margin-bottom: 14px;">
                                <strong style="display: block; font-size: 13px; color: var(--text-main); margin-bottom: 8px;">Video Resources</strong>
                                <ul style="margin: 0; padding-left: 18px; color: var(--text-secondary); font-size: 13px; line-height: 1.6;">
                                    ${r.video_resources.map(v => `<li style="margin-bottom: 6px;"><a href="${v.url}" target="_blank" rel="noopener noreferrer" style="color: var(--pink-deep); text-decoration: none;">${v.id}. ${v.title}</a></li>`).join('')}
                                </ul>
                            </div>
                        ` : ''}
                    </div>

                <!-- Card Actions & Feedback -->
                <div style="border-top: 1px solid var(--border-color); padding-top: 14px; margin-top: auto;">
                    <div class="flex-between flex-wrap" style="gap: 10px; align-items: center;">
                        <div>
                            ${isCompleted ? `
                                <span class="data-badge green-bg" style="font-size: 12px; font-weight: 700;">✓ Completed Today</span>
                            ` : `
                                <button class="btn btn-primary btn-sm" onclick="window.RecommendationsManager.executeAction('${r.action_type}', '${r.content_id}')">
                                    ${r.action_label || 'Start Action'} ${r.duration ? `• ${r.duration}` : ''}
                                </button>
                            `}
                        </div>

                        <!-- Feedback Rating Buttons -->
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <button class="btn btn-ghost btn-sm ${feedback === 'Helpful' ? 'active' : ''}" title="Helpful" onclick="window.RecommendationsManager.sendFeedback('${r.id}', 'Helpful')" style="font-size: 12px; padding: 4px 8px; ${feedback === 'Helpful' ? 'background: var(--pink-soft); color: var(--pink-deep);' : ''}">
                                👍
                            </button>
                            <button class="btn btn-ghost btn-sm ${feedback === 'Not Helpful' ? 'active' : ''}" title="Not Helpful" onclick="window.RecommendationsManager.sendFeedback('${r.id}', 'Not Helpful')" style="font-size: 12px; padding: 4px 8px; ${feedback === 'Not Helpful' ? 'background: var(--bg-main);' : ''}">
                                👎
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    openWhyModal: function(recId) {
        const detailEl = document.getElementById(`why-detail-${recId}`);
        if (detailEl) {
            detailEl.classList.toggle('hidden');
        }
    },

    executeAction: function(actionType, contentId) {
        if (actionType === 'session') {
            if (window.WellnessManager && contentId) {
                window.WellnessManager.startSession(contentId);
            } else if (window.navigateToRoute) {
                window.navigateToRoute('wellness');
            }
        } else if (actionType === 'water') {
            if (window.NutritionTracker) {
                window.NutritionTracker.logWaterQuick(250);
            } else if (window.navigateToRoute) {
                window.navigateToRoute('nutrition');
            }
        } else if (actionType === 'report') {
            if (window.navigateToRoute) {
                window.navigateToRoute('reports');
            }
        } else if (actionType === 'link') {
            if (contentId) {
                window.open(contentId, '_blank', 'noopener,noreferrer');
            }
        } else {
            if (window.navigateToRoute) window.navigateToRoute('wellness');
        }
    },

    sendFeedback: async function(recId, rating) {
        try {
            await window.ApiClient.post(`/recommendations/${recId}/feedback`, { rating });
            window.UI.showToast(`Feedback recorded: ${rating}`, 'success');
            await this.render();
        } catch (e) {
            console.warn('[Feedback] error:', e);
        }
    },

    updateDashboardPreview: function(recs) {
        const dashContainer = document.getElementById('dashboard-rec-preview-container');
        if (!dashContainer) return;

        if (!recs || recs.length === 0) {
            dashContainer.innerHTML = `<p class="text-sm text-secondary">No current recommendations.</p>`;
            return;
        }

        const top2 = recs.slice(0, 2);
        dashContainer.innerHTML = top2.map(r => `
            <div class="card-panel" style="padding: 16px; border-radius: 14px; margin-bottom: 10px; background: var(--bg-main);">
                <div class="flex-between mb-1">
                    <strong style="font-size: 14px; color: var(--text-main);">${r.title}</strong>
                    <span class="data-badge" style="font-size: 10px; background: var(--pink-soft); color: var(--pink-deep);">${r.level}</span>
                </div>
                <p class="text-xs text-secondary mb-2">${r.summary}</p>
                <div class="flex-between">
                    <span class="text-xs text-muted">Reason: ${r.reason}</span>
                    <button class="btn btn-secondary btn-sm" style="font-size: 11px; padding: 3px 10px;" onclick="window.RecommendationsManager.executeAction('${r.action_type}', '${r.content_id}')">
                        ${r.action_label}
                    </button>
                </div>
            </div>
        `).join('');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.RecommendationsManager.init();
});
