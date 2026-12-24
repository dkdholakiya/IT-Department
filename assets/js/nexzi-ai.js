/**
 * Nexzi AI Assistant — Dashboard Chat UI Controller
 * Features smooth modal transitions, realistic thinking/data-collection steps,
 * and progressive response streaming. Permission-gated via dashboard.nexzi_ai.
 */
(function () {
  'use strict';

  const fabBtn = document.getElementById('nexziFabBtn');
  const modal = document.getElementById('nexziAiModal');
  if (!modal) return;

  const expandBtn = document.getElementById('nexziExpandBtn');
  const closeBtn = document.getElementById('closeNexziAiBtn');
  const clearBtn = document.getElementById('nexziClearBtn');
  const headerBot = document.getElementById('nexziHeaderBot');
  const headerStatus = document.getElementById('nexziHeaderStatus');
  const statsEl = document.getElementById('nexziQuickStats');
  const messagesEl = document.getElementById('nexziMessages');
  const suggestionsEl = document.getElementById('nexziSuggestions');
  const form = document.getElementById('nexziAskForm');
  const input = document.getElementById('nexziQuestionInput');
  const sendBtn = document.getElementById('nexziSendBtn');

  const baseUrl = (window.NEXZI_BASE_URL || './').replace(/\/?$/, '/');
  const aiLogoUrl = window.NEXZI_AI_LOGO_URL || (baseUrl + 'assets/images/ai-logo.webp');
  const aiLogoFallback = window.NEXZI_AI_LOGO_FALLBACK || (baseUrl + 'assets/images/ai-logo.svg');
  const userKey = (window.PORTAL_USER && window.PORTAL_USER.email) ? String(window.PORTAL_USER.email).toLowerCase() : 'guest';
  const STORAGE_KEY = 'nexzi_chat_state_v1_' + userKey;
  let chatState = { stats: [], suggestions: [], messages: [] };
  let initialized = false;
  let isBusy = false;

  function saveChatState() {
    try {
      if (chatState.messages.length > 50) {
        chatState.messages = chatState.messages.slice(-50);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chatState));
    } catch (_err) {}
  }

  function clearSavedChatState() {
    chatState = { stats: [], suggestions: [], messages: [] };
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {}
  }

  function getBotAvatarHtml(thinking) {
    return (
      '<div class="' + (thinking ? 'nexzi-bot-thinking ' : '') + 'w-9 h-7 rounded-xl border border-[var(--glass-border-strong)] flex items-center justify-center shrink-0 p-0.5 mt-0.5 shadow-sm" style="background: var(--glass-surface);">' +
        '<svg viewBox="0 0 46 32" class="w-7 h-5 overflow-visible" fill="none">' +
          '<rect x="1" y="1" width="44" height="30" rx="15" fill="#ffffff" stroke="var(--glass-border-strong, rgba(124, 58, 237, 0.45))" stroke-width="1.2" />' +
          '<rect x="3.8" y="3.8" width="38.4" height="24.4" rx="12.2" fill="url(#nexziChatBotRimGrad)" />' +
          '<rect x="6.6" y="6.6" width="32.8" height="18.8" rx="9.4" fill="#08080d" />' +
          '<rect class="nexzi-bot-eye" x="14.2" y="10.8" width="5.0" height="10.4" rx="2.5" fill="#ffffff" />' +
          '<rect class="nexzi-bot-eye" x="26.8" y="10.8" width="5.0" height="10.4" rx="2.5" fill="#ffffff" />' +
        '</svg>' +
      '</div>'
    );
  }

  function setHeaderThinking(active, text) {
    if (headerBot) {
      headerBot.classList.toggle('nexzi-bot-thinking', !!active);
    }
    if (headerStatus) {
      headerStatus.innerHTML = active
        ? '<span class="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-ping inline-block"></span><span>' + escapeHtml(text || 'Collecting portal data...') + '</span>'
        : '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span><span>Online • Live CE &amp; IT Portal Intelligence</span>';
    }
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatAnswer(text) {
    let html = escapeHtml(text);
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-[var(--text-primary)]">$1</strong>');
    html = html.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-[var(--color-primary)]/10 text-[var(--text-accent)] text-[11px] font-mono">$1</code>');
    html = html.replace(/_(.+?)_/g, '<em class="opacity-80">$1</em>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  function isCasualMessage(question) {
    const q = (question || '').toLowerCase().replace(/[^\w\s]/g, '').trim();
    return /^(hi+|hey+|hello+|hii+|yo+|good morning|good afternoon|good evening|how are you|whats up|thanks|thank you|thx|ok|okay|cool|nice|bye|goodbye)$/.test(q);
  }

  function getThinkingSteps(question) {
    if (isCasualMessage(question)) {
      return ['Thinking...'];
    }
    const q = (question || '').toLowerCase();
    if (/free|busy|lecture|timetable|schedule|room|lab/.test(q)) {
      return [
        'Analyzing schedule query...',
        'Collecting live timetable & room occupancy data...',
        'Cross-checking faculty availability...'
      ];
    }
    if (/zero|incident|claim|absent/.test(q)) {
      return [
        'Understanding incident query...',
        'Scanning zero-student log records...',
        'Summarizing claim statuses...'
      ];
    }
    if (/drive|ctl|folder|scan/.test(q)) {
      return [
        'Checking CTL Drive query...',
        'Collecting Drive folder scan logs & compliance...',
        'Preparing status report...'
      ];
    }
    if (/faculty|staff|hod|incharge|prof/.test(q)) {
      return [
        'Searching faculty directory...',
        'Collecting department profiles & assignments...',
        'Compiling faculty details...'
      ];
    }
    return [
      'Analyzing your request...',
      'Collecting live CE & IT portal datasets...',
      'Synthesizing response...'
    ];
  }

  function createThinkingBubble(firstStep) {
    const wrapper = document.createElement('div');
    wrapper.className = 'flex items-start gap-2.5 justify-start nexzi-msg-enter';
    wrapper.innerHTML = getBotAvatarHtml(true);

    const bubble = document.createElement('div');
    bubble.className = 'max-w-[85%] px-4 py-3 rounded-2xl rounded-tl-sm border border-[var(--glass-border)] flex items-center gap-3';
    bubble.style.background = 'var(--drawer-item-bg)';

    bubble.innerHTML =
      '<div class="flex items-center gap-1 shrink-0">' +
        '<span class="nexzi-dot w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]"></span>' +
        '<span class="nexzi-dot w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]"></span>' +
        '<span class="nexzi-dot w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]"></span>' +
      '</div>' +
      '<span class="nexzi-step-label text-xs font-medium text-[var(--text-secondary)] transition-opacity duration-200">' +
        escapeHtml(firstStep) +
      '</span>';

    wrapper.appendChild(bubble);
    messagesEl.appendChild(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    setHeaderThinking(true, firstStep);

    return {
      el: wrapper,
      setStep: function (label) {
        setHeaderThinking(true, label);
        const span = wrapper.querySelector('.nexzi-step-label');
        if (!span) return;
        span.style.opacity = '0.3';
        setTimeout(function () {
          span.textContent = label;
          span.style.opacity = '1';
        }, 120);
      }
    };
  }

  function appendUserMessage(content, skipSave) {
    if (!skipSave) {
      chatState.messages.push({ role: 'user', content: String(content || '') });
      saveChatState();
    }
    const wrapper = document.createElement('div');
    wrapper.className = 'flex justify-end nexzi-msg-enter';

    const bubble = document.createElement('div');
    bubble.className = 'max-w-[78%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-[var(--color-primary)] text-white font-medium shadow-sm';
    bubble.textContent = content;

    wrapper.appendChild(bubble);
    messagesEl.appendChild(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  async function appendAiMessageAnimated(content, highlights, instant, skipSave) {
    if (!skipSave) {
      chatState.messages.push({
        role: 'ai',
        content: String(content || ''),
        highlights: Array.isArray(highlights) ? highlights : []
      });
      saveChatState();
    }
    const wrapper = document.createElement('div');
    wrapper.className = 'flex items-start gap-2.5 justify-start nexzi-msg-enter';
    wrapper.innerHTML = getBotAvatarHtml(false);

    const bubble = document.createElement('div');
    bubble.className = 'max-w-[86%] px-4 py-3 rounded-2xl rounded-tl-sm border border-[var(--glass-border)] text-[var(--text-secondary)] leading-relaxed';
    bubble.style.background = 'var(--drawer-item-bg)';

    const textContainer = document.createElement('div');
    bubble.appendChild(textContainer);

    wrapper.appendChild(bubble);
    messagesEl.appendChild(wrapper);

    if (instant) {
      textContainer.innerHTML = formatAnswer(content);
    } else {
      // Progressive word-chunk streaming for a natural AI typing feel
      const words = String(content).split(/(\s+)/);
      let acc = '';
      const step = Math.max(2, Math.ceil(words.length / 45));
      for (let i = 0; i < words.length; i += step) {
        acc += words.slice(i, i + step).join('');
        textContainer.innerHTML = formatAnswer(acc);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        await sleep(18);
      }
      textContainer.innerHTML = formatAnswer(content);
    }

    if (Array.isArray(highlights) && highlights.length > 0) {
      const grid = document.createElement('div');
      grid.className = 'mt-2.5 pt-2.5 border-t border-[var(--glass-border-light)] grid grid-cols-2 sm:grid-cols-3 gap-1.5 nexzi-msg-enter';
      highlights.forEach(function (h) {
        const card = document.createElement('div');
        card.className = 'px-2.5 py-1.5 rounded-xl border border-[var(--glass-border-light)]';
        card.style.background = 'var(--glass-surface)';
        card.innerHTML =
          '<div class="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">' + escapeHtml(h.label) + '</div>' +
          '<div class="text-xs font-extrabold text-[var(--text-primary)]">' + escapeHtml(h.value) + '</div>';
        grid.appendChild(card);
      });
      bubble.appendChild(grid);
    }

    // Subtle Copy action bar on AI responses
    const metaRow = document.createElement('div');
    metaRow.className = 'mt-2 pt-1.5 border-t border-[var(--glass-border-light)]/60 flex items-center justify-end gap-2';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer';
    copyBtn.innerHTML = '<svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span>';
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(String(content || '')).then(function () {
          copyBtn.querySelector('span').textContent = 'Copied!';
          setTimeout(function () { copyBtn.querySelector('span').textContent = 'Copy'; }, 1500);
        });
      }
    });
    metaRow.appendChild(copyBtn);
    bubble.appendChild(metaRow);

    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderSuggestions(list) {
    suggestionsEl.innerHTML = '';
    if (!Array.isArray(list)) return;
    list.forEach(function (text) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[var(--glass-border)] text-[var(--text-primary)] hover:bg-[var(--color-primary)]/15 transition cursor-pointer';
      chip.style.background = 'var(--glass-surface)';
      chip.textContent = text;
      chip.addEventListener('click', function () {
        askQuestion(text);
      });
      suggestionsEl.appendChild(chip);
    });
  }

  function renderStats(stats) {
    statsEl.innerHTML = '';
    if (!Array.isArray(stats)) return;
    stats.forEach(function (s) {
      const card = document.createElement('div');
      card.className = 'px-2.5 py-1.5 rounded-xl border border-[var(--glass-border-light)] nexzi-msg-enter';
      card.style.background = 'var(--glass-surface)';
      card.innerHTML = '<div class="text-[10px] text-[var(--text-secondary)] truncate">' + escapeHtml(s.label) + '</div>' +
        '<div class="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">' + escapeHtml(s.value) + '</div>';
      statsEl.appendChild(card);
    });
  }

  async function loadSummary() {
    messagesEl.innerHTML = '';
    const thinking = createThinkingBubble('Initializing Nexzi AI & syncing portal metrics...');
    try {
      const fetchPromise = fetch(baseUrl + 'api/nexzi/summary', {
        headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' }
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, json: j }; }); });

      const [res] = await Promise.all([fetchPromise, sleep(650)]);
      thinking.el.remove();
      setHeaderThinking(false);

      if (!res.ok || !res.json.success) {
        await appendAiMessageAnimated(res.json.error || 'Unable to load Nexzi AI summary.', [], true);
        return;
      }
      const d = res.json.data || {};
      chatState.stats = d.quickStats || [];
      chatState.suggestions = d.suggestions || [];
      renderStats(chatState.stats);
      renderSuggestions(chatState.suggestions);
      await appendAiMessageAnimated(d.greeting || 'Nexzi AI is ready.', [], false);
      initialized = true;
    } catch (err) {
      thinking.el.remove();
      setHeaderThinking(false);
      await appendAiMessageAnimated('Connection error while loading Nexzi AI.', [], true);
    }
  }

  async function askQuestion(question) {
    const q = (question || '').trim();
    if (!q || isBusy) return;

    isBusy = true;
    sendBtn.disabled = true;
    input.value = '';
    appendUserMessage(q);

    const steps = getThinkingSteps(q);
    const thinking = createThinkingBubble(steps[0]);

    const fetchPromise = fetch(baseUrl + 'api/nexzi/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify({ question: q })
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, json: j }; });
    });

    // Run staged thinking / data-collection animation in parallel with API fetch
    const thinkingSequence = (async function () {
      if (steps.length === 1) {
        await sleep(320);
        return;
      }
      await sleep(480);
      thinking.setStep(steps[1]);
      await sleep(620);
      thinking.setStep(steps[2]);
      await sleep(450);
    })();

    try {
      const [res] = await Promise.all([fetchPromise, thinkingSequence]);
      thinking.el.remove();
      setHeaderThinking(false);

      if (!res.ok || !res.json.success) {
        await appendAiMessageAnimated(res.json.error || 'Access denied or error processing request.', [], true);
      } else {
        const d = res.json.data || {};
        await appendAiMessageAnimated(d.answer || 'No data found.', d.highlights || [], false);
        if (Array.isArray(d.suggestions) && d.suggestions.length) {
          chatState.suggestions = d.suggestions;
          saveChatState();
          renderSuggestions(d.suggestions);
        }
      }
    } catch (err) {
      thinking.el.remove();
      setHeaderThinking(false);
      await appendAiMessageAnimated('Network error communicating with Nexzi AI.', [], true);
    } finally {
      isBusy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  function dismissAttractCallout() {
    const callout = document.getElementById('nexziAttractCallout');
    if (callout) {
      callout.classList.add('hidden');
    }
    if (fabBtn) fabBtn.classList.remove('nexzi-btn-attract');
    try { sessionStorage.setItem('nexzi_callout_seen', '1'); } catch (e) {}
  }

  function initAttractCallout() {
    const callout = document.getElementById('nexziAttractCallout');
    const closeCallout = document.getElementById('nexziCalloutClose');
    if (!callout) return;

    let seen = false;
    try { seen = sessionStorage.getItem('nexzi_callout_seen') === '1'; } catch (e) {}
    if (seen) return;

    setTimeout(function () {
      if (!modal.classList.contains('hidden')) return;
      callout.classList.remove('hidden');
      if (fabBtn) fabBtn.classList.add('nexzi-btn-attract');
    }, 900);

    if (closeCallout) {
      closeCallout.addEventListener('click', function (e) {
        e.stopPropagation();
        dismissAttractCallout();
      });
    }

    // Auto-fade callout gently after 10 seconds so it never clutters the screen
    setTimeout(dismissAttractCallout, 11000);
  }

  async function restoreChatState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.messages) || parsed.messages.length === 0) {
        return false;
      }
      chatState = {
        stats: Array.isArray(parsed.stats) ? parsed.stats : [],
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
        messages: parsed.messages
      };
      messagesEl.innerHTML = '';
      renderStats(chatState.stats);
      renderSuggestions(chatState.suggestions);
      for (let i = 0; i < chatState.messages.length; i++) {
        const msg = chatState.messages[i];
        if (msg.role === 'user') {
          appendUserMessage(msg.content, true);
        } else {
          await appendAiMessageAnimated(msg.content, msg.highlights || [], true, true);
        }
      }
      initialized = true;
      return true;
    } catch (_err) {
      return false;
    }
  }

  async function openModal() {
    dismissAttractCallout();
    if (fabBtn) fabBtn.classList.add('nexzi-fab-hidden');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    requestAnimationFrame(function () {
      modal.classList.add('nexzi-open');
    });
    if (!initialized) {
      const restored = await restoreChatState();
      if (!restored) {
        loadSummary();
      }
    }
    setTimeout(function () { input.focus(); }, 160);
  }

  function closeModal() {
    modal.classList.remove('nexzi-open');
    setTimeout(function () {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      modal.classList.remove('nexzi-expanded');
      if (fabBtn) fabBtn.classList.remove('nexzi-fab-hidden');
    }, 240);
  }

  if (fabBtn) {
    fabBtn.addEventListener('click', openModal);
  }
  if (expandBtn) {
    expandBtn.addEventListener('click', function () {
      modal.classList.toggle('nexzi-expanded');
    });
  }
  if (new URLSearchParams(window.location.search).get('nexzi') === '1') {
    openModal();
  }
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (isBusy) return;
      clearSavedChatState();
      initialized = false;
      loadSummary();
    });
  }

  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeModal();
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    askQuestion(input.value);
  });

  initAttractCallout();
})();
