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
        </div>
      </div>

    </div><!-- /right column -->
  </div><!-- /main wrapper -->

  <!-- ================= APPLICATION JAVASCRIPT ================= -->
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/vendor/threejs/three.min.js') : 'assets/vendor/threejs/three.min.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/sidebar.js') : 'assets/js/sidebar.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/navbar.js') : 'assets/js/navbar.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/orbii-dashboard.js') : 'assets/js/orbii-dashboard.js'; ?>"></script>
</body>
</html>
