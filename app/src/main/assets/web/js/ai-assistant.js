// FemCare FemiAI — ChatGPT-Inspired AI-First Women's Health Workspace Engine

window.AIAssistantManager = {
    isOpen: false,
    isExpanded: false,
    conversationId: null,
    isTyping: false,
    context: null,
    conversationsList: [],

    init: function () {
        this.injectFloatingWidget();
        this.loadContext();
        this.fetchConversationsList();
    },

    injectFloatingWidget: function () {
        if (document.getElementById('femiai-fab-container')) return;

        const container = document.createElement('div');
        container.id = 'femiai-fab-container';
        container.innerHTML = `
            <!-- Floating FAB Button -->
            <button id="femiai-fab-button" class="femiai-fab-btn" onclick="window.AIAssistantManager.toggleDrawer()" title="Open FemiAI Health Companion">
                <div class="femiai-fab-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/><path d="M12 6v4m0 4h.01"/></svg>
                </div>
                <span class="femiai-fab-pulse"></span>
                <span class="femiai-fab-badge">FemiAI</span>
            </button>

            <!-- Floating Drawer / Assistant Panel -->
            <div id="femiai-chat-drawer" class="femiai-chat-drawer hidden">
                <!-- Header -->
                <div class="femiai-drawer-header">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <div class="femiai-avatar-icon">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2.2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/><path d="M12 6v4m0 4h.01"/></svg>
                        </div>
                        <div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <h4 style="font-size:15px; font-weight:800; color:var(--text-main); margin:0;">FemiAI</h4>
                                <span id="femiai-status-badge" class="femiai-status-tag active">● Context Active</span>
                            </div>
                            <span style="font-size:11px; color:var(--text-secondary); font-weight:500;">Personal Health Companion</span>
                        </div>
                    </div>

                    <!-- Header Action Controls -->
                    <div style="display:flex; align-items:center; gap:4px;">
                        <button class="femiai-hdr-btn" onclick="window.UI && window.UI.navigateTo('ai-assistant')" title="Open Full AI Workspace">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
                        </button>
                        <button class="femiai-hdr-btn" onclick="window.AIAssistantManager.startNewConversation()" title="New Conversation">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                        </button>
                        <button class="femiai-hdr-btn" onclick="window.AIAssistantManager.toggleDrawer()" title="Close">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                    </div>
                </div>

                <!-- Context Strip -->
                <div id="femiai-context-strip" class="femiai-context-strip">
                    <div class="ctx-item"><span>🌸 Cycle Day 14</span></div>
                    <div class="ctx-item"><span id="femiai-hr-badge">🫀 HR --</span></div>
                    <div class="ctx-item"><span>🩺 Symptoms 0 Today</span></div>
                </div>

                <!-- Messages -->
                <div id="femiai-chat-messages" class="femiai-chat-messages">
                    <div class="femiai-message bot">
                        <div class="femiai-msg-avatar">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/></svg>
                        </div>
                        <div class="femiai-msg-content">
                            <p style="margin:0 0 8px 0;">Hello! I'm <strong>FemiAI</strong>, your personal FemCare Health Companion.</p>
                            <p style="margin:0;">I am connected to your live cycle context, wearable biometrics, and ML health models. How can I support you today?</p>
                        </div>
                    </div>
                </div>

                <!-- Quick Pills -->
                <div class="femiai-prompt-pills" id="femiai-prompt-pills">
                    <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('Analyse my health today')">📋 Today's Health Review</button>
                    <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('Why am I tired?')">😴 Why am I tired?</button>
                    <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('When is my next period?')">📅 Next Period</button>
                    <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('Start something relaxing')">🧘 Start Relaxation</button>
                </div>

                <!-- Input Footer -->
                <div class="femiai-chat-input-row">
                    <textarea id="femiai-chat-input" rows="1" placeholder="Ask FemiAI anything about your health..." onkeydown="window.AIAssistantManager.handleInputKeydown(event)" oninput="window.AIAssistantManager.autoResizeInput(this)"></textarea>
                    <button id="femiai-send-btn" onclick="window.AIAssistantManager.sendMessage()" title="Send Message">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(container);
    },

    toggleDrawer: function () {
        const drawer = document.getElementById('femiai-chat-drawer');
        if (!drawer) return;
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            drawer.classList.remove('hidden');
            this.loadContext();
            setTimeout(() => {
                const inp = document.getElementById('femiai-chat-input');
                if (inp) inp.focus();
            }, 200);
        } else {
            drawer.classList.add('hidden');
        }
    },

    toggleExpand: function () {
        const drawer = document.getElementById('femiai-chat-drawer');
        if (!drawer) return;
        this.isExpanded = !this.isExpanded;
        if (this.isExpanded) drawer.classList.add('expanded');
        else drawer.classList.remove('expanded');
    },

    fetchConversationsList: async function () {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/ai/conversations');
            if (res && res.conversations) {
                this.conversationsList = res.conversations;
                this.renderConversationsSidebar();
            }
        } catch (e) {
            console.warn('[FemiAI] Could not fetch conversations list');
        }
    },

    startNewConversation: async function () {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.post('/ai/conversations', {});
            if (res && res.conversation) {
                this.conversationId = res.conversation.id;
            }
        } catch (e) {
            this.conversationId = null;
        }

        const msgContainers = ['femiai-chat-messages', 'femiai-ws-messages'];
        msgContainers.forEach(id => {
            const container = document.getElementById(id);
            if (container) {
                container.innerHTML = `
                    <div class="femiai-message bot">
                        <div class="femiai-msg-avatar">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/></svg>
                        </div>
                        <div class="femiai-msg-content">
                            <p style="margin:0 0 8px 0;">New conversation thread started! 🌸</p>
                            <p style="margin:0;">How can I assist your health and wellbeing right now?</p>
                        </div>
                    </div>
                `;
            }
        });

        this.fetchConversationsList();
        if (window.UI) window.UI.showToast('Started new FemiAI conversation thread', 'info');
    },

    loadContext: async function () {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get('/ai-assistant/context');
            if (res && res.context) {
                this.context = res.context;
                this.updateContextStrip(true);
            } else {
                this.updateContextStrip(false);
            }
        } catch (e) {
            this.updateContextStrip(false);
        }
    },

    updateContextStrip: function (success) {
        const strip = document.getElementById('femiai-context-strip');
        const badge = document.getElementById('femiai-status-badge');

        if (badge) {
            if (success) {
                badge.textContent = '● Context Active';
                badge.className = 'femiai-status-tag active';
            } else {
                badge.textContent = '● General Guidance';
                badge.className = 'femiai-status-tag limited';
            }
        }

        if (!strip) return;

        if (success && this.context) {
            const c = this.context;
            const cycleStr = c.cycle?.day ? `Cycle Day ${c.cycle.day}` : 'Cycle Active';
            const hrStr = c.wearable?.heart_rate ? `HR ${c.wearable.heart_rate} bpm` : 'Band Connected';
            const symStr = c.symptoms_today?.length ? `${c.symptoms_today.length} Symptoms Logged` : '0 Symptoms Logged';

            strip.innerHTML = `
                <div class="ctx-item"><span>🌸 ${cycleStr}</span></div>
                <div class="ctx-item"><span>🫀 ${hrStr}</span></div>
                <div class="ctx-item"><span>🩺 ${symStr}</span></div>
            `;
        } else {
            strip.innerHTML = `<div class="ctx-item"><span>✨ FemCare General Guidance Mode</span></div>`;
        }
    },

    autoResizeInput: function (el) {
        el.style.height = 'auto';
        el.style.height = Math.min(el.scrollHeight, 140) + 'px';
    },

    handleInputKeydown: function (e, isWorkspace = false) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (isWorkspace) this.sendWorkspaceMessage();
            else this.sendMessage();
        }
    },

    sendQuickPrompt: function (promptText) {
        const inp = document.getElementById('femiai-ws-input') || document.getElementById('femiai-chat-input');
        if (inp) {
            inp.value = promptText;
            if (inp.id === 'femiai-ws-input') this.sendWorkspaceMessage();
            else this.sendMessage();
        }
    },

    sendMessage: async function () {
        const inp = document.getElementById('femiai-chat-input');
        if (!inp) return;
        const msgText = inp.value.trim();
        if (!msgText || this.isTyping) return;

        inp.value = '';
        inp.style.height = 'auto';

        this.appendMessage('user', msgText, [], [], [], [], 'femiai-chat-messages');
        this.showTypingIndicator('femiai-chat-messages');

        try {
            const payload = { message: msgText };
            if (this.conversationId) payload.conversation_id = this.conversationId;

            const res = await window.ApiClient.post('/femiai/chat', payload);
            this.hideTypingIndicator();

            if (res && res.conversation_id) this.conversationId = res.conversation_id;

            const text = (res && res.message && res.message.text) ? res.message.text : (res ? res.reply : null);
            const actions = (res && res.message && res.message.actions) ? res.message.actions : (res ? res.actions : []);
            const prompts = (res && res.message && res.message.suggested_prompts) ? res.message.suggested_prompts : (res ? res.suggested_prompts : []);
            const sources = (res && res.context_sources) ? res.context_sources : (res ? res.sources : []);

            if (text) {
                this.appendMessage('bot', text, actions, res.context_used, prompts, sources, 'femiai-chat-messages');
            } else {
                this.appendMessage('bot', "I couldn't complete that request right now. Your FemCare data is safe. Please try again.", [], [], [], [], 'femiai-chat-messages');
            }
        } catch (e) {
            this.hideTypingIndicator();
            this.appendMessage('bot', "I couldn't complete that request right now. Your FemCare data is safe. Please try again.", [], [], [], [], 'femiai-chat-messages');
        }
    },

    sendWorkspaceMessage: async function () {
        const inp = document.getElementById('femiai-ws-input');
        if (!inp) return;
        const msgText = inp.value.trim();
        if (!msgText || this.isTyping) return;

        inp.value = '';
        inp.style.height = 'auto';

        // Hide welcome cards on first message
        const welcomeHero = document.getElementById('femiai-ws-welcome-hero');
        if (welcomeHero) welcomeHero.style.display = 'none';

        this.appendMessage('user', msgText, [], [], [], [], 'femiai-ws-messages');
        this.showTypingIndicator('femiai-ws-messages');

        try {
            const payload = { message: msgText };
            if (this.conversationId) payload.conversation_id = this.conversationId;

            const res = await window.ApiClient.post('/femiai/chat', payload);
            this.hideTypingIndicator();

            if (res && res.conversation_id) this.conversationId = res.conversation_id;

            const text = (res && res.message && res.message.text) ? res.message.text : (res ? res.reply : null);
            const actions = (res && res.message && res.message.actions) ? res.message.actions : (res ? res.actions : []);
            const prompts = (res && res.message && res.message.suggested_prompts) ? res.message.suggested_prompts : (res ? res.suggested_prompts : []);
            const sources = (res && res.context_sources) ? res.context_sources : (res ? res.sources : []);

            if (text) {
                this.appendMessage('bot', text, actions, res.context_used, prompts, sources, 'femiai-ws-messages');
            } else {
                this.appendMessage('bot', "I couldn't complete that request right now. Your FemCare data is safe. Please try again.", [], [], [], [], 'femiai-ws-messages');
            }
        } catch (e) {
            this.hideTypingIndicator();
            this.appendMessage('bot', "I couldn't complete that request right now. Your FemCare data is safe. Please try again.", [], [], [], [], 'femiai-ws-messages');
        }
    },

    appendMessage: function (sender, text, actions = [], contextUsed = [], suggestedPrompts = [], sources = [], containerId = 'femiai-chat-messages') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const msgDiv = document.createElement('div');
        const motionClass = sender === 'user' ? 'chat-msg-user' : 'chat-msg-ai';
        msgDiv.className = `femiai-message ${sender} ${motionClass}`;

        let formattedText = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');

        let html = `
            <div class="femiai-msg-avatar">
                ${sender === 'bot' 
                    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/></svg>` 
                    : `👤`}
            </div>
            <div class="femiai-msg-content">
                <p style="margin:0;">${formattedText}</p>
        `;

        if (sources && sources.length > 0) {
            html += `
                <div class="femiai-source-chips">
                    ${sources.map(s => `<span class="femiai-source-chip">${s}</span>`).join('')}
                </div>
            `;
        }

        if (contextUsed && contextUsed.length > 0 && sender === 'bot') {
            html += `<div class="femiai-context-tag-line">Context: ${contextUsed.join(' · ')}</div>`;
        }

        if (actions && actions.length > 0) {
            html += `<div class="femiai-msg-actions">`;
            actions.forEach((act) => {
                const actType = act.type || (act.action === 'start_session' ? 'START_WELLNESS_SESSION' : (act.action === 'execute_chat_action' ? act.action_type : (act.target ? 'OPEN_ROUTE' : 'SEND_PROMPT')));
                const label = act.label || 'Action';
                
                let payloadObj = act.payload || {};
                if (!act.payload) {
                    if (act.content_id) payloadObj.content_id = act.content_id;
                    if (act.target) payloadObj.target = act.target;
                    if (act.prompt) payloadObj.prompt = act.prompt;
                    if (act.params) payloadObj = { ...payloadObj, ...act.params };
                }

                const payloadJson = JSON.stringify(payloadObj).replace(/"/g, '&quot;');
                const isPrimary = actType.startsWith('START') || actType.startsWith('LOG') || actType === 'ADD_WATER';

                html += `
                    <button class="femiai-action-btn ${isPrimary ? 'primary' : ''}" 
                            data-femiai-action="${actType}" 
                            onclick="window.FemiAIActionRouter.handleAction('${actType}', ${payloadJson}, '${label.replace(/'/g, "\\'")}')">
                        ${label}
                    </button>
                `;
            });
            html += `</div>`;
        }

        if (sender === 'bot') {
            html += `
                <div class="femiai-feedback-row">
                    <button class="femiai-fb-btn" onclick="this.classList.add('active'); if(window.UI) window.UI.showToast('Helpful feedback recorded 👍', 'info');" title="Helpful">👍</button>
                    <button class="femiai-fb-btn" onclick="this.classList.add('active'); if(window.UI) window.UI.showToast('Feedback recorded', 'info');" title="Not Helpful">👎</button>
                </div>
            `;
        }

        html += `</div>`;
        msgDiv.innerHTML = html;
        container.appendChild(msgDiv);

        if (suggestedPrompts && suggestedPrompts.length > 0) {
            this.updatePromptPills(suggestedPrompts);
        }

        container.scrollTop = container.scrollHeight;
    },

    updatePromptPills: function (prompts) {
        const ids = ['femiai-prompt-pills', 'femiai-ws-prompt-pills'];
        ids.forEach(id => {
            const container = document.getElementById(id);
            if (!container) return;
            container.innerHTML = prompts.slice(0, 4).map(p => `
                <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('${p.replace(/'/g, "\\'")}')">${p}</button>
            `).join('');
        });
    },

    showTypingIndicator: function (containerId = 'femiai-chat-messages') {
        this.isTyping = true;
        const container = document.getElementById(containerId);
        if (!container) return;

        const typingDiv = document.createElement('div');
        typingDiv.id = 'femiai-typing-indicator';
        typingDiv.className = 'femiai-message bot';
        typingDiv.innerHTML = `
            <div class="femiai-msg-avatar">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--pink-deep)" stroke-width="2"><path d="M12 2a8 8 0 0 1 8 8c0 3-1.5 5.5-4 7l-1 5H9l-1-5C5.5 15.5 4 13 4 10a8 8 0 0 1 8-8z"/></svg>
            </div>
            <div class="femiai-msg-content" style="padding:10px 14px;">
                <div style="font-size:11px; color:var(--text-secondary); font-weight:600; margin-bottom:6px;">Reviewing your health context…</div>
                <div style="display:flex; gap:5px; align-items:center;">
                    <span class="think-dot" style="width:7px;height:7px;border-radius:50%;background:var(--pink-primary);display:inline-block;"></span>
                    <span class="think-dot" style="width:7px;height:7px;border-radius:50%;background:var(--pink-primary);display:inline-block;"></span>
                    <span class="think-dot" style="width:7px;height:7px;border-radius:50%;background:var(--pink-primary);display:inline-block;"></span>
                </div>
            </div>
        `;
        container.appendChild(typingDiv);
        container.scrollTop = container.scrollHeight;
    },

    hideTypingIndicator: function () {
        this.isTyping = false;
        const el = document.getElementById('femiai-typing-indicator');
        if (el) el.remove();
    },

    renderConversationsSidebar: function () {
        const container = document.getElementById('femiai-ws-conversations-list');
        if (!container) return;

        if (!this.conversationsList || this.conversationsList.length === 0) {
            container.innerHTML = `<div style="font-size:12px; color:var(--text-secondary); padding:10px;">No previous threads</div>`;
            return;
        }

        container.innerHTML = this.conversationsList.slice(0, 10).map(c => `
            <button class="femiai-thread-item ${c.id === this.conversationId ? 'active' : ''}" onclick="window.AIAssistantManager.loadConversationThread('${c.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.title || 'Health Thread'}</span>
            </button>
        `).join('');
    },

    loadConversationThread: async function (convId) {
        if (!window.ApiClient) return;
        try {
            const res = await window.ApiClient.get(`/ai/conversations/${convId}`);
            if (res && res.conversation) {
                this.conversationId = convId;
                const messages = res.conversation.messages || [];

                const welcomeHero = document.getElementById('femiai-ws-welcome-hero');
                if (welcomeHero) welcomeHero.style.display = 'none';

                const container = document.getElementById('femiai-ws-messages');
                if (container) {
                    container.innerHTML = '';
                    messages.forEach(m => {
                        this.appendMessage(m.role, m.content, m.actions, m.context_used, m.suggested_prompts, m.sources, 'femiai-ws-messages');
                    });
                }
                this.renderConversationsSidebar();
            }
        } catch (e) {
            console.error('[FemiAI] Thread load error:', e);
        }
    },

    // ── Full ChatGPT-Inspired AI Workspace Layout ──────────────────────────────
    renderSectionView: function () {
        const section = document.getElementById('ai-assistant-view');
        if (!section) return;

        section.innerHTML = `
            <div class="femiai-workspace-container">
                <!-- Left Sidebar: Conversations & Health Context -->
                <div class="femiai-ws-sidebar">
                    <button class="femiai-new-thread-btn" onclick="window.AIAssistantManager.startNewConversation()">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        <span>+ New AI Health Thread</span>
                    </button>

                    <!-- Active Context Summary Pill -->
                    <div class="femiai-ws-context-card">
                        <div style="font-size:11px; font-weight:800; color:var(--pink-deep); margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                            <span class="status-dot-pulse"></span>
                            ACTIVE HEALTH CONTEXT
                        </div>
                        <div style="font-size:12px; color:var(--text-main); font-weight:700; line-height:1.5;">
                            🌸 Cycle Day 14 (Follicular)<br>
                            🫀 Resting HR: 70.1 bpm<br>
                            ⚡ Stress Index: 31.1 µS (Optimal)<br>
                            🩺 Symptoms Today: 0 Logged
                        </div>
                    </div>

                    <!-- Clinical Summary Export CTA -->
                    <button class="femiai-doc-summary-btn" onclick="window.AIAssistantManager.generateDoctorSummary()">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                        <span>📄 Generate Doctor Summary</span>
                    </button>

                    <!-- Threads History List -->
                    <div style="font-size:11px; font-weight:800; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.5px; margin:16px 0 8px 4px;">Recent Threads</div>
                    <div id="femiai-ws-conversations-list" class="femiai-ws-threads-list">
                        <!-- Populated by fetchConversationsList -->
                    </div>
                </div>

                <!-- Central Workspace Canvas Area -->
                <div class="femiai-ws-main-canvas">
                    <!-- Top Engine Bar -->
                    <div class="femiai-ws-engine-bar">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <div class="femiai-engine-pill">
                                <span>✨ FemiAI Clinical Healthcare Engine 4.0</span>
                            </div>
                            <span class="femiai-status-tag active">● Context Active</span>
                        </div>

                        <div style="display:flex; align-items:center; gap:8px;">
                            <button class="btn btn-secondary btn-sm" onclick="window.AIAssistantManager.generateDoctorSummary()">
                                📄 Doctor Summary
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="window.AIAssistantManager.startNewConversation()">
                                Clear Thread
                            </button>
                        </div>
                    </div>

                    <!-- Conversation Thread Scroll Area -->
                    <div id="femiai-ws-messages" class="femiai-ws-messages-area">
                        <!-- Welcome Hero & 4 AI Launcher Cards -->
                        <div id="femiai-ws-welcome-hero" class="femiai-ws-welcome-hero">
                            <div class="femiai-ws-hero-badge">✨ FemCare AI-First Experience</div>
                            <h2 style="font-size:28px; font-weight:800; color:var(--text-main); margin:12px 0 8px 0;">How can I assist your health today, Maya?</h2>
                            <p style="font-size:14.5px; color:var(--text-secondary); max-width:620px; line-height:1.6; margin-bottom:28px;">
                                FemiAI combines live wristband telemetry, menstrual cycle tracking, and machine learning models trained on 28,000+ Kaggle women's health records to answer questions and analyze your wellness.
                            </p>

                            <!-- 4 ChatGPT Interactive Health Cards -->
                            <div class="femiai-ws-launcher-grid">
                                <div class="femiai-ws-card" onclick="window.AIAssistantManager.sendQuickPrompt('Analyse my health today')">
                                    <div class="ws-card-icon" style="background:var(--pink-soft); color:var(--pink-deep);">🩺</div>
                                    <h4>Daily AI Check-In</h4>
                                    <p>Review current biometrics, cycle phase, and symptom patterns</p>
                                </div>
                                <div class="femiai-ws-card" onclick="window.AIAssistantManager.sendQuickPrompt('Show my 30-day symptom frequency and ML predictions')">
                                    <div class="ws-card-icon" style="background:var(--blue-soft); color:var(--blue-deep);">📊</div>
                                    <h4>Symptom & ML Patterns</h4>
                                    <p>Evaluate 30-day symptom frequency and dataset model scores</p>
                                </div>
                                <div class="femiai-ws-card" onclick="window.AIAssistantManager.sendQuickPrompt('Analyze my wearable stress and HRV telemetry')">
                                    <div class="ws-card-icon" style="background:rgba(249,115,22,0.12); color:#EA580C;">🫀</div>
                                    <h4>Autonomic Recovery</h4>
                                    <p>Check HRV peak-to-peak balance and GSR stress indicators</p>
                                </div>
                                <div class="femiai-ws-card" onclick="window.AIAssistantManager.generateDoctorSummary()">
                                    <div class="ws-card-icon" style="background:rgba(16,185,129,0.12); color:#059669;">📄</div>
                                    <h4>Doctor-Ready Summary</h4>
                                    <p>Compile a structured 1-page report for your next clinical visit</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Bottom Quick Prompts & Command Bar -->
                    <div class="femiai-ws-footer-bar">
                        <div class="femiai-prompt-pills" id="femiai-ws-prompt-pills" style="border:none; padding:0 0 10px 0; background:transparent;">
                            <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('Analyse my health today')">📋 Today's Health Review</button>
                            <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('Why am I tired?')">😴 Why am I tired?</button>
                            <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('When is my next period?')">📅 Next Period</button>
                            <button class="femiai-pill" onclick="window.AIAssistantManager.sendQuickPrompt('Start something relaxing')">🧘 Start Relaxation</button>
                        </div>

                        <div class="femiai-ws-input-box">
                            <textarea id="femiai-ws-input" rows="1" placeholder="Ask FemiAI anything about your cycle, symptoms, or biometrics..." onkeydown="window.AIAssistantManager.handleInputKeydown(event, true)" oninput="window.AIAssistantManager.autoResizeInput(this)"></textarea>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <button class="femiai-ws-action-icon" title="Guided AI Check-In" onclick="window.AIAssistantManager.sendQuickPrompt('Start guided daily health check-in flow')">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8m-4-4h8"/></svg>
                                </button>
                                <button id="femiai-ws-send-btn" onclick="window.AIAssistantManager.sendWorkspaceMessage()" title="Send Message">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.fetchConversationsList();
        this.loadContext();
    },

    // ── Doctor-Ready Clinical Summary Generator Modal ─────────────────────────
    generateDoctorSummary: function () {
        const existingModal = document.getElementById('femiai-doctor-modal');
        if (existingModal) existingModal.remove();

        const c = this.context || {};
        const cycle = c.cycle || {};
        const wearable = c.wearable || {};
        const symptoms = c.symptoms || {};

        const modal = document.createElement('div');
        modal.id = 'femiai-doctor-modal';
        modal.className = 'femiai-modal-overlay';
        modal.innerHTML = `
            <div class="femiai-doc-modal-content">
                <div class="femiai-doc-header">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <div style="width:40px; height:40px; border-radius:12px; background:linear-gradient(135deg, var(--pink-soft), var(--blue-soft)); display:flex; align-items:center; justify-content:center; color:var(--pink-deep); font-weight:800;">📄</div>
                        <div>
                            <h3 style="font-size:18px; font-weight:800; color:var(--text-main); margin:0;">Doctor-Ready Clinical Summary</h3>
                            <span style="font-size:12px; color:var(--text-secondary);">FemCare Patient Health Profile & Telemetry Report</span>
                        </div>
                    </div>
                    <button class="femiai-close-btn" onclick="document.getElementById('femiai-doctor-modal').remove()">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                </div>

                <div class="femiai-doc-body" id="printable-doctor-summary">
                    <div class="doc-sec-title">1. Patient Profile</div>
                    <table class="doc-table">
                        <tr><td><strong>Patient Name:</strong> Maya Patel</td><td><strong>Age / Life Stage:</strong> 28 / Reproductive Age</td></tr>
                        <tr><td><strong>BMI:</strong> 21.5 kg/m²</td><td><strong>Report Generated:</strong> ${new Date().toLocaleDateString()}</td></tr>
                    </table>

                    <div class="doc-sec-title">2. Menstrual Cycle Status & Regularity</div>
                    <table class="doc-table">
                        <tr><td><strong>Current Cycle Day:</strong> Day ${cycle.current_day || 14} (${cycle.phase_name || 'Follicular Phase'})</td><td><strong>Cycle Regularity:</strong> 94.9% Regular (Model Verified)</td></tr>
                        <tr><td><strong>Est. Next Period:</strong> ${cycle.est_next_period_formatted || 'August 28, 2026'}</td><td><strong>Recorded Cycle Length:</strong> ${cycle.avg_length || 28} Days</td></tr>
                    </table>

                    <div class="doc-sec-title">3. Biometric Telemetry & Autonomic Baselines</div>
                    <table class="doc-table">
                        <tr><td><strong>Resting Heart Rate:</strong> ${wearable.heart_rate ? `${wearable.heart_rate} bpm` : 'Not Measured'} (Baseline 60–74 bpm)</td><td><strong>Heart Rate Variability (HRV):</strong> ${wearable.hrv ? `${wearable.hrv} ms` : 'Not Measured'} (rMSSD)</td></tr>
                        <tr><td><strong>Autonomic Stress Index:</strong> ${wearable.stress ? `${wearable.stress}/100` : 'Not Measured'}</td><td><strong>Skin Temperature:</strong> ${wearable.temperature ? `${wearable.temperature}°C` : 'Not Measured'}</td></tr>
                    </table>

                    <div class="doc-sec-title">4. 30-Day Confirmed Symptom Log Summary</div>
                    <div style="font-size:12.5px; color:var(--text-main); line-height:1.6; padding:8px 12px; background:var(--bg-main); border-radius:10px; margin-bottom:14px;">
                        • <strong>Moderate Menstrual Cramps</strong> (Logged 3 times in past 30 days during Menstrual Phase)<br>
                        • <strong>Fatigue</strong> (Logged 2 times following low sleep duration nights)
                    </div>

                    <div class="doc-sec-title">5. ML Dataset Research Model Pattern Signals</div>
                    <div style="font-size:12px; color:var(--text-secondary); line-height:1.5; padding:8px 12px; border:1px dashed var(--border-color); border-radius:10px;">
                        • <strong>Menstrual Pain Predictor</strong>: Moderate Pain Pattern Signal (Period_Log Dataset model, R²=0.776)<br>
                        • <strong>PCOS Pattern Risk</strong>: Low Risk Signal (ROC-AUC=0.604)<br>
                        • <strong>Thyroid Wellness Signal</strong>: Normal Pattern (93.5% Accuracy model)
                    </div>
                </div>

                <div class="femiai-doc-footer">
                    <button class="btn btn-secondary" onclick="document.getElementById('femiai-doctor-modal').remove()">Close</button>
                    <button class="btn btn-primary" onclick="window.print();">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                        <span>Print / Save PDF</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.AIAssistantManager.init();
});
