<?php
$page_title = 'Engineering Dept CE & IT — Smart Management Dashboard';
$page_css = ['assets/css/dashboard.css', 'assets/css/orbii-dashboard.css'];
include dirname(__DIR__) . '/partials/dashboard-head.php';

$baseUrl = function_exists('base_url') ? base_url('/') : './';
$canUseNexziAi = \Core\Auth::can('dashboard.nexzi_ai');
?>

  <!-- Custom AI Interactive Cursor -->
  <div id="custom-cursor" aria-hidden="true">
    <div id="custom-cursor-dot"></div>
  </div>

  <!-- Theme-Synced Neon / Frosted Hexagonal Grid Background System -->
  <div id="tile-bg-wrapper" aria-hidden="true">
    <canvas id="hex-canvas"></canvas>
    <div id="hex-center-bloom"></div>
    <div id="hex-vignette"></div>
  </div>

  <!-- 3D Three.js Scene Container (Interactive 3D NEXZI AI Model) -->
  <div id="canvas-container" class="fixed inset-0 w-full h-full z-[5] touch-none"></div>

  <!-- MAIN WRAPPER: Overlayed cleanly above 3D stage; pointer-events-none on open stage so NEXZI stays interactive -->
  <div class="relative z-10 max-w-[1600px] w-full mx-auto px-3 sm:px-5 lg:px-6 pt-[72px] sm:pt-[76px] lg:pt-3.5 pb-5 lg:pb-3.5 min-h-screen lg:h-screen lg:max-h-screen flex flex-col lg:flex-row gap-3.5 lg:gap-4 overflow-x-hidden lg:overflow-hidden pointer-events-none">

    <div class="pointer-events-auto flex shrink-0">
      <?php
      $active_page = 'dashboard';
      $sidebar_mode = 'nav';
      $sidebar_active_label = 'Smart Dashboard';
      include dirname(__DIR__) . '/partials/sidebar.php';
      ?>
    </div>

    <!-- ================= RIGHT COLUMN: FIXED TOP NAVBAR + 3D AI STAGE OVERLAY ================= -->
    <div class="flex-1 min-h-0 min-w-0 flex flex-col justify-between gap-3 lg:gap-3.5 h-full">

      <!-- FIXED / STICKY TOP NAVBAR -->
      <header class="shrink-0 z-30 pointer-events-auto">
        <?php
        $nav_title = 'Engineering Dept CE & IT';
        $nav_subtitle = 'CE & IT Academic Portal';
        $nav_search_placeholder = 'Search metrics, faculty, schedules, modules...';
        include dirname(__DIR__) . '/partials/navbar.php';
        ?>
      </header>

      <!-- BOTTOM FLOATING ACTION BAR: Link to Dashboard Analytics & Cards Page -->
      <div class="mt-auto pb-2 sm:pb-4 flex flex-col items-center justify-end gap-3 z-20">
        <div class="pointer-events-auto orbii-cta-pill rounded-full p-1.5 sm:p-2 flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-full">
          <div class="hidden sm:flex items-center gap-2 pl-3 pr-1">
            <span class="w-2 h-2 rounded-full bg-[var(--color-primary)] animate-pulse"></span>
            <span class="text-xs font-semibold text-[var(--text-secondary)]">NEXZI AI Active</span>
          </div>

          <a
            href="<?php echo htmlspecialchars($baseUrl); ?>analytics"
            id="openAnalyticsCardsBtn"
            class="orbii-primary-btn inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-white text-xs sm:text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <path d="M3 3v18h18"/>
              <path d="M18 17V9"/>
              <path d="M13 17V5"/>
              <path d="M8 17v-3"/>
            </svg>
            <span>View Analytics &amp; Cards</span>
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </a>

          <?php if ($canUseNexziAi): ?>
          <button
            type="button"
            id="openNexziAiBtn"
            class="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer border border-[var(--glass-border-strong)] bg-[var(--drawer-item-bg)] hover:bg-[var(--color-primary)]/15 text-[var(--text-primary)] shadow-sm"
          >
            <svg class="w-4 h-4 shrink-0 text-[var(--text-accent)]" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>
            </svg>
            <span>Ask Nexzi AI</span>
          </button>
          <?php endif; ?>
        </div>
      </div>

    </div><!-- /right column -->
  </div><!-- /main wrapper -->

  <?php if ($canUseNexziAi): ?>
  <!-- ================= NEXZI AI CHAT MODAL (PERMISSION-GATED & THEME-SYNCED) ================= -->
  <style>
    #nexziAiModal {
      opacity: 0;
      transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #nexziAiModal.nexzi-open {
      opacity: 1;
    }
    #nexziAiDialog {
      transform: translateY(14px) scale(0.97);
      opacity: 0;
      transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease;
    }
    #nexziAiModal.nexzi-open #nexziAiDialog {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    @keyframes nexziMsgIn {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .nexzi-msg-enter {
      animation: nexziMsgIn 0.26s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes nexziDotPulse {
      0%, 80%, 100% { transform: scale(0.65); opacity: 0.4; }
      40%           { transform: scale(1); opacity: 1; }
    }
    .nexzi-dot {
      animation: nexziDotPulse 1.2s infinite ease-in-out both;
    }
    .nexzi-dot:nth-child(2) { animation-delay: 0.16s; }
    .nexzi-dot:nth-child(3) { animation-delay: 0.32s; }
    @keyframes nexziBotFloat {
      0%, 100% { transform: translateY(0px); }
      50%      { transform: translateY(-2.5px); }
    }
    @keyframes nexziEyeBlink {
      0%, 92%, 100% { transform: scaleY(1); }
      96%           { transform: scaleY(0.12); }
    }
    @keyframes nexziEyeThink {
      0%, 100% { opacity: 1; transform: scaleY(1); }
      50%      { opacity: 0.45; transform: scaleY(0.65); }
    }
    .nexzi-bot-float {
      animation: nexziBotFloat 3.2s ease-in-out infinite;
    }
    .nexzi-bot-eye {
      transform-box: fill-box;
      transform-origin: center;
      animation: nexziEyeBlink 4.2s infinite;
    }
    .nexzi-bot-thinking .nexzi-bot-eye {
      animation: nexziEyeThink 0.75s ease-in-out infinite;
    }
    @keyframes nexziBtnGlow {
      0%, 100% { box-shadow: 0 0 0 0 rgba(var(--color-primary-rgb, 124, 58, 237), 0.45); }
      50%      { box-shadow: 0 0 0 8px rgba(var(--color-primary-rgb, 124, 58, 237), 0); }
    }
    .nexzi-btn-attract {
      animation: nexziBtnGlow 2s ease-in-out infinite;
    }
    @keyframes nexziCalloutFloat {
      0%, 100% { transform: translateY(0px); }
      50%      { transform: translateY(-4px); }
    }
    .nexzi-callout-bubble {
      animation: nexziMsgIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards, nexziCalloutFloat 3s ease-in-out 0.4s infinite;
    }
  </style>
  <div id="nexziAiModal" class="fixed inset-0 z-50 hidden items-center justify-center p-3 sm:p-6 bg-black/45 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="nexziAiTitle">
    <div
      id="nexziAiDialog"
      class="w-full max-w-4xl h-[86vh] max-h-[780px] rounded-3xl border border-[var(--glass-border-strong)] backdrop-blur-2xl flex flex-col overflow-hidden text-[var(--text-primary)]"
      style="background: var(--glass-surface-strong); box-shadow: var(--glass-shadow);"
    >
      <!-- Header -->
      <div class="px-5 sm:px-6 py-3.5 border-b border-[var(--glass-border-light)] flex items-center justify-between gap-3 shrink-0">
        <div class="flex items-center gap-3.5 min-w-0">
          <div id="nexziHeaderBot" class="nexzi-bot-float w-12 h-9 rounded-2xl bg-[var(--color-primary)]/10 border border-[var(--glass-border-strong)] flex items-center justify-center shrink-0 p-1 shadow-sm">
            <svg viewBox="0 0 46 32" class="w-9 h-6 overflow-visible" fill="none">
              <defs>
                <linearGradient id="nexziChatBotRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="var(--color-primary-light, #A78BFA)" />
                  <stop offset="100%" stop-color="var(--color-primary, #7C3AED)" />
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
              <h2 id="nexziAiTitle" class="text-sm sm:text-base font-extrabold tracking-tight truncate text-[var(--text-primary)]">NEXZI AI Assistant</h2>
              <span class="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-[var(--color-primary)]/15 text-[var(--text-accent)] border border-[var(--glass-border-strong)]">Basic Trial</span>
            </div>
            <p id="nexziHeaderStatus" class="text-[11px] text-[var(--text-secondary)] truncate flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
              <span>Online • Live CE &amp; IT Portal Intelligence</span>
            </p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" id="nexziClearBtn" class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--color-primary)]/10 transition cursor-pointer" title="Reset conversation">Reset</button>
          <button type="button" id="closeNexziAiBtn" class="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--color-primary)]/10 transition cursor-pointer" aria-label="Close Nexzi AI">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>

      <!-- Quick Stats Strip -->
      <div id="nexziQuickStats" class="px-5 py-2.5 border-b border-[var(--glass-border-light)] grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0" style="background: var(--drawer-item-bg);"></div>

      <!-- Messages Feed -->
      <div id="nexziMessages" class="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3.5 text-xs sm:text-sm"></div>

      <!-- Suggestion Chips -->
      <div id="nexziSuggestions" class="px-5 py-2.5 border-t border-[var(--glass-border-light)] flex flex-wrap gap-1.5 shrink-0" style="background: var(--drawer-item-bg);"></div>

      <!-- Input Form -->
      <form id="nexziAskForm" class="p-3.5 border-t border-[var(--glass-border-light)] flex items-center gap-2 shrink-0">
        <input
          type="text"
          id="nexziQuestionInput"
          autocomplete="off"
          placeholder="Ask Nexzi anything (e.g. Who is free right now? Zero student alerts...)"
          class="flex-1 min-w-0 px-4 py-2.5 rounded-2xl border border-[var(--glass-border)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--color-primary)]"
          style="background: var(--drawer-item-bg);"
        />
        <button
          type="submit"
          id="nexziSendBtn"
          class="orbii-primary-btn px-4 py-2.5 rounded-2xl text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
        >
          <span>Ask</span>
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
        </button>
      </form>
    </div>
  </div>
  <?php endif; ?>

  <!-- ================= APPLICATION JAVASCRIPT ================= -->
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/vendor/threejs/three.min.js') : 'assets/vendor/threejs/three.min.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/sidebar.js') : 'assets/js/sidebar.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/navbar.js') : 'assets/js/navbar.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/orbii-dashboard.js') : 'assets/js/orbii-dashboard.js'; ?>"></script>
  <?php if ($canUseNexziAi): ?>
  <script>window.NEXZI_BASE_URL = <?php echo json_encode($baseUrl); ?>;</script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/nexzi-ai.js') : 'assets/js/nexzi-ai.js'; ?>"></script>
  <?php endif; ?>
</body>
</html>
