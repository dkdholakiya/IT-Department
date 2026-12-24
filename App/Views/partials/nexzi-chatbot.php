<?php
/**
 * Shared Bottom-Right NEXZI AI Chatbot Partial
 * Rendered globally on all portal pages (permission-gated via dashboard.nexzi_ai).
 */
if (!class_exists('Core\Auth') || !\Core\Auth::can('dashboard.nexzi_ai')) {
    return;
}

$nexziBaseUrl = function_exists('base_url') ? base_url('/') : './';
$nexziCssUrl = function_exists('v_asset') ? v_asset('assets/css/nexzi-chatbot.css') : 'assets/css/nexzi-chatbot.css';
$nexziJsUrl = function_exists('v_asset') ? v_asset('assets/js/nexzi-ai.js') : 'assets/js/nexzi-ai.js';
$nexziLogoWebp = function_exists('v_asset') ? v_asset('assets/images/ai-logo.webp') : 'assets/images/ai-logo.webp';
$nexziLogoSvg = function_exists('v_asset') ? v_asset('assets/images/ai-logo.svg') : 'assets/images/ai-logo.svg';
?>
<link rel="stylesheet" href="<?php echo htmlspecialchars($nexziCssUrl, ENT_QUOTES, 'UTF-8'); ?>" />

<!-- ================= FLOATING BOTTOM-RIGHT NEXZI AI LAUNCHER ================= -->
<div id="nexziFabWrap">
  <!-- Non-intrusive Welcome Callout -->
  <div id="nexziAttractCallout" class="hidden mb-3 w-64 pointer-events-auto" role="status">
    <div
      class="nexzi-callout-bubble relative px-3.5 py-2.5 rounded-2xl border border-[var(--glass-border-strong)] backdrop-blur-xl text-left"
      style="background: var(--glass-surface-strong); box-shadow: var(--glass-shadow);"
    >
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-start gap-2 min-w-0">
          <span class="w-2 h-2 rounded-full bg-[var(--color-primary)] mt-1.5 shrink-0 animate-ping"></span>
          <p class="text-[11.5px] leading-snug font-medium text-[var(--text-primary)]">
            <span class="font-bold text-[var(--text-accent)]">NEXZI AI is ready!</span> Ask about faculty, free slots &amp; live alerts.
          </p>
        </div>
        <button type="button" id="nexziCalloutClose" class="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs leading-none p-0.5 cursor-pointer shrink-0" aria-label="Dismiss tip">&times;</button>
      </div>
      <div class="absolute -bottom-1.5 right-6 w-3 h-3 rotate-45 border-r border-b border-[var(--glass-border-strong)]" style="background: var(--glass-surface-strong);"></div>
    </div>
  </div>

  <!-- Circular Theme-Synced NEXZI AI Model Launcher -->
  <button
    type="button"
    id="nexziFabBtn"
    aria-label="Open NEXZI AI Chatbot"
    title="Ask NEXZI AI"
  >
    <span class="nexzi-fab-tooltip">Ask NEXZI AI</span>
    <span class="nexzi-fab-inner">
      <svg viewBox="0 0 46 32" class="nexzi-fab-robot" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="nexziFabRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--color-primary-light, #a78bfa)" />
            <stop offset="100%" stop-color="var(--color-primary, #7c3aed)" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="44" height="30" rx="15" fill="#ffffff" stroke="var(--glass-border-strong, rgba(124, 58, 237, 0.45))" stroke-width="1.2" />
        <rect x="3.8" y="3.8" width="38.4" height="24.4" rx="12.2" fill="url(#nexziFabRimGrad)" />
        <rect x="6.6" y="6.6" width="32.8" height="18.8" rx="9.4" fill="#08080d" />
        <rect class="nexzi-bot-eye" x="14.2" y="10.8" width="5.0" height="10.4" rx="2.5" fill="#ffffff" />
        <rect class="nexzi-bot-eye" x="26.8" y="10.8" width="5.0" height="10.4" rx="2.5" fill="#ffffff" />
      </svg>
    </span>
    <span class="nexzi-fab-status-dot" aria-hidden="true"></span>
  </button>
</div>

<!-- ================= NEXZI AI CHATBOT DRAWER / MODAL ================= -->
<div
  id="nexziAiModal"
  class="fixed inset-0 z-50 hidden items-end justify-end p-3 sm:p-5"
  role="dialog"
  aria-modal="true"
  aria-labelledby="nexziAiTitle"
>
  <div
    id="nexziAiDialog"
    class="rounded-3xl border border-[var(--glass-border-strong)] backdrop-blur-2xl flex flex-col overflow-hidden text-[var(--text-primary)]"
    style="background: var(--glass-surface-strong); box-shadow: var(--glass-shadow);"
  >
    <!-- Header -->
    <div class="px-4 sm:px-5 py-3 border-b border-[var(--glass-border-light)] flex items-center justify-between gap-2.5 shrink-0">
      <div class="flex items-center gap-3 min-w-0">
        <div id="nexziHeaderBot" class="nexzi-bot-float w-12 h-9 rounded-2xl bg-[var(--color-primary)]/10 border border-[var(--glass-border-strong)] flex items-center justify-center shrink-0 p-1 shadow-sm">
          <svg viewBox="0 0 46 32" class="w-9 h-6 overflow-visible" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="nexziChatBotRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="var(--color-primary-light, #a78bfa)" />
                <stop offset="100%" stop-color="var(--color-primary, #7c3aed)" />
              </linearGradient>
            </defs>
            <rect x="1" y="1" width="44" height="30" rx="15" fill="#ffffff" stroke="var(--glass-border-strong, rgba(124, 58, 237, 0.45))" stroke-width="1.2" />
            <rect x="3.8" y="3.8" width="38.4" height="24.4" rx="12.2" fill="url(#nexziChatBotRimGrad)" />
            <rect x="6.6" y="6.6" width="32.8" height="18.8" rx="9.4" fill="#08080d" />
            <rect class="nexzi-bot-eye" x="14.2" y="10.8" width="5.0" height="10.4" rx="2.5" fill="#ffffff" />
            <rect class="nexzi-bot-eye" x="26.8" y="10.8" width="5.0" height="10.4" rx="2.5" fill="#ffffff" />
          </svg>
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h2 id="nexziAiTitle" class="text-sm font-extrabold tracking-tight truncate text-[var(--text-primary)]">NEXZI AI</h2>
            <span class="px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider rounded-full bg-[var(--color-primary)]/15 text-[var(--text-accent)] border border-[var(--glass-border-strong)]">Assistant</span>
          </div>
          <p id="nexziHeaderStatus" class="text-[11px] text-[var(--text-secondary)] truncate flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
            <span>Online • Live CE &amp; IT Portal Intelligence</span>
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <button
          type="button"
          id="nexziExpandBtn"
          class="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--color-primary)]/10 transition cursor-pointer"
          title="Expand / Restore"
          aria-label="Expand or restore chat window"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
          </svg>
        </button>
        <button
          type="button"
          id="nexziClearBtn"
          class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--color-primary)]/10 transition cursor-pointer"
          title="Reset conversation"
        >Reset</button>
        <button
          type="button"
          id="closeNexziAiBtn"
          class="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--color-primary)]/10 transition cursor-pointer"
          title="Minimize"
          aria-label="Close Nexzi AI"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>

    <!-- Quick Stats Strip -->
    <div id="nexziQuickStats" class="px-4 py-2 border-b border-[var(--glass-border-light)] grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0" style="background: var(--drawer-item-bg);"></div>

    <!-- Messages Feed -->
    <div id="nexziMessages" class="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 space-y-3 text-xs sm:text-[13px]"></div>

    <!-- Suggestion Chips -->
    <div id="nexziSuggestions" class="px-4 py-2 border-t border-[var(--glass-border-light)] flex flex-wrap gap-1.5 shrink-0" style="background: var(--drawer-item-bg);"></div>

    <!-- Input Form -->
    <form id="nexziAskForm" class="p-3 border-t border-[var(--glass-border-light)] flex items-center gap-2 shrink-0">
      <input
        type="text"
        id="nexziQuestionInput"
        autocomplete="off"
        placeholder="Ask NEXZI anything..."
        class="flex-1 min-w-0 px-3.5 py-2 rounded-2xl border border-[var(--glass-border)] text-xs sm:text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--color-primary)]"
        style="background: var(--drawer-item-bg);"
      />
      <button
        type="submit"
        id="nexziSendBtn"
        class="orbii-primary-btn px-3.5 py-2 rounded-2xl text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
        style="background: var(--color-primary);"
      >
        <span>Send</span>
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
      </button>
    </form>
  </div>
</div>

<script>
  window.NEXZI_BASE_URL = <?php echo json_encode($nexziBaseUrl, JSON_UNESCAPED_SLASHES); ?>;
  window.NEXZI_AI_LOGO_URL = <?php echo json_encode($nexziLogoWebp, JSON_UNESCAPED_SLASHES); ?>;
  window.NEXZI_AI_LOGO_FALLBACK = <?php echo json_encode($nexziLogoSvg, JSON_UNESCAPED_SLASHES); ?>;
</script>
<script src="<?php echo htmlspecialchars($nexziJsUrl, ENT_QUOTES, 'UTF-8'); ?>"></script>

