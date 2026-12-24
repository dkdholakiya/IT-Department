<?php
$page_title = 'Drive Scan Summaries — CE & IT Department';
$page_css = [
    'assets/vendor/flatpickr/flatpickr.min.css',
    'assets/vendor/bootstrap-icons/bootstrap-icons.min.css',
    'assets/css/zero-student-report.css',
    'assets/css/ctldrive.css',
];
$extra_head = '<script src="' . (function_exists('v_asset') ? v_asset('assets/vendor/flatpickr/flatpickr.min.js') : 'assets/vendor/flatpickr/flatpickr.min.js') . '"></script>' .
              '<script src="' . (function_exists('v_asset') ? v_asset('assets/vendor/xlsx/xlsx.full.min.js') : 'assets/vendor/xlsx/xlsx.full.min.js') . '"></script>' .
              '<script src="' . (function_exists('v_asset') ? v_asset('assets/vendor/html2pdf/html2pdf.bundle.min.js') : 'assets/vendor/html2pdf/html2pdf.bundle.min.js') . '"></script>';
include dirname(__DIR__) . '/partials/dashboard-head.php';
$canViewAll = $canViewAll ?? false;
$canScan    = $canScan ?? false;
$canDownload = $canDownload ?? false;
?>

  <div class="max-w-[1600px] w-full mx-auto px-3 sm:px-5 lg:px-6 pt-[72px] sm:pt-[76px] lg:pt-3.5 pb-6 sm:pb-8 lg:pb-3.5 min-h-screen lg:h-screen lg:max-h-screen flex flex-col lg:flex-row gap-2.5 sm:gap-3 lg:gap-4 overflow-x-hidden lg:overflow-hidden">

    <!-- Shared Samsung Edge Shortcut Sidebar -->
    <?php
    $active_page = 'ctldrive';
    $sidebar_mode = 'nav';
    $sidebar_active_label = 'Drive Folder Scanner';
    include dirname(__DIR__) . '/partials/sidebar.php';
    ?>

    <div class="flex-1 min-h-0 min-w-0 flex flex-col gap-2.5 sm:gap-3 lg:gap-3">

      <!-- TOP NAVIGATION BAR -->
      <?php
      $nav_title = 'Drive Scan Summaries';
      $nav_subtitle = $canViewAll
          ? 'CE & IT Department • All Faculty Date-Wise Google Drive Scan Reports'
          : 'My Google Drive Folder Scan History & Date-Wise Reports';
      $nav_search_placeholder = 'Search faculty name, folder, date...';
      $nav_back_url = function_exists('base_url') ? base_url('/dashboard') : './dashboard';
      include dirname(__DIR__) . '/partials/navbar.php';
      ?>

      <!-- MAIN WORKSPACE -->
      <main class="flex-1 min-h-0 min-w-0 p-3 sm:p-4 lg:p-5 flex flex-col justify-between overflow-hidden relative gap-3 glass-card">

        <!-- 1. KPI CARDS & PRIMARY ACTION BAR -->
        <div class="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-2.5 pb-2.5 border-b border-black/5 dark:border-white/10 shrink-0">

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 min-w-0">
            <div class="p-2.5 sm:p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 flex items-center justify-between">
              <div class="min-w-0">
                <span class="text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] block truncate">Saved Scans</span>
                <div class="text-base sm:text-xl font-bold font-serif text-[var(--text-primary)] mt-0.5 leading-none" id="kpiScans">0</div>
              </div>
              <div class="w-8 h-8 rounded-xl bg-[var(--color-primary)]/15 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                <i class="bi bi-folder-check text-sm"></i>
              </div>
            </div>

            <div class="p-2.5 sm:p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 flex items-center justify-between">
              <div class="min-w-0">
                <span class="text-[9.5px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block truncate">Non-Empty Folders</span>
                <div class="text-base sm:text-xl font-bold font-serif text-emerald-600 dark:text-emerald-400 mt-0.5 leading-none" id="kpiNonEmpty">0</div>
              </div>
              <div class="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <i class="bi bi-file-earmark-check text-sm"></i>
              </div>
            </div>

            <div class="p-2.5 sm:p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 flex items-center justify-between">
              <div class="min-w-0">
                <span class="text-[9.5px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 block truncate">Empty Folders</span>
                <div class="text-base sm:text-xl font-bold font-serif text-rose-600 dark:text-rose-400 mt-0.5 leading-none" id="kpiEmpty">0</div>
              </div>
              <div class="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <i class="bi bi-folder-x text-sm"></i>
              </div>
            </div>

            <div class="p-2.5 sm:p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 flex items-center justify-between">
              <div class="min-w-0">
                <span class="text-[9.5px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400 block truncate">Emails Sent</span>
                <div class="text-base sm:text-xl font-bold font-serif text-blue-600 dark:text-blue-400 mt-0.5 leading-none" id="kpiEmails">0</div>
              </div>
              <div class="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <i class="bi bi-envelope-check text-sm"></i>
              </div>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center gap-2 shrink-0 flex-wrap">
            <?php if ($canDownload): ?>
            <button type="button" onclick="exportIndexSummary('both')" class="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition cursor-pointer">
              <i class="bi bi-download"></i>
              <span>Export PDF &amp; Excel</span>
            </button>
            <button type="button" onclick="exportIndexSummary('excel')" class="h-8 px-2.5 rounded-xl glass-pill text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition cursor-pointer">
              <i class="bi bi-file-earmark-excel"></i> Excel
            </button>
            <button type="button" onclick="exportIndexSummary('pdf')" class="h-8 px-2.5 rounded-xl glass-pill text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition cursor-pointer">
              <i class="bi bi-file-earmark-pdf"></i> PDF
            </button>
            <?php endif; ?>

            <?php if ($canScan): ?>
            <a href="<?php echo function_exists('base_url') ? base_url('/ctldrive-create') : './ctldrive-create'; ?>" class="h-8 px-3.5 rounded-xl bg-[var(--color-primary)] hover:brightness-105 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition">
              <i class="bi bi-plus-lg"></i>
              <span>Auto Scan / New Scan</span>
            </a>
            <?php endif; ?>
          </div>
        </div>

        <!-- 2. FILTERS TOOLBAR -->
        <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div class="flex flex-wrap items-center gap-2">
            <div class="relative">
              <input type="text" id="filterDate" placeholder="All Dates (Filter by Date)" class="h-8 pl-8 pr-7 rounded-xl glass-pill text-xs text-[var(--text-primary)] focus:outline-none w-48">
              <i class="bi bi-calendar3 text-xs text-[var(--text-muted)] absolute left-2.5 top-2"></i>
              <button type="button" id="clearDateBtn" onclick="clearDateFilter()" class="hidden text-xs text-[var(--text-muted)] hover:text-rose-500 absolute right-2 top-2 cursor-pointer" title="Clear Date">&times;</button>
            </div>

            <?php if ($canViewAll): ?>
            <div class="inline-flex items-center p-0.5 rounded-full glass-pill border border-white/80 dark:border-white/10">
              <button type="button" class="dept-filter-btn px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-primary)] text-white cursor-pointer" data-dept="ALL" onclick="setDeptFilter('ALL')">All</button>
              <button type="button" class="dept-filter-btn px-2.5 py-0.5 rounded-full text-[11px] font-bold text-[var(--text-muted)] cursor-pointer" data-dept="IT" onclick="setDeptFilter('IT')">IT Dept</button>
              <button type="button" class="dept-filter-btn px-2.5 py-0.5 rounded-full text-[11px] font-bold text-[var(--text-muted)] cursor-pointer" data-dept="CE" onclick="setDeptFilter('CE')">CE Dept</button>
            </div>
            <?php endif; ?>
          </div>

          <span class="text-[11px] font-semibold text-[var(--text-muted)]" id="showingCountLabel">Showing 0 records</span>
        </div>

        <!-- 3. SEPARATE DATA TABLES (IT & CE) -->
        <div class="flex-1 min-h-0 overflow-auto ctldrive-custom-scroll space-y-4 pr-0.5">

          <!-- IT DEPARTMENT TABLE -->
          <section id="itSectionWrapper" class="rounded-2xl border border-black/5 dark:border-white/10 bg-white/40 dark:bg-black/20 overflow-hidden">
            <div class="px-3.5 py-2.5 bg-indigo-500/10 dark:bg-indigo-500/15 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                <h2 class="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">IT Department</h2>
              </div>
              <span id="itCountBadge" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">0 records</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="bg-slate-100/95 dark:bg-slate-900/95 text-[10.5px] uppercase tracking-wider text-[var(--text-muted)] border-b border-black/10 dark:border-white/10">
                  <tr>
                    <th class="py-2.5 px-3">#</th>
                    <th class="py-2.5 px-3">Date</th>
                    <th class="py-2.5 px-3">Faculty</th>
                    <th class="py-2.5 px-3">Dept</th>
                    <th class="py-2.5 px-3">Folder</th>
                    <th class="py-2.5 px-3 text-center">Folders</th>
                    <th class="py-2.5 px-3 text-center">Non-Empty</th>
                    <th class="py-2.5 px-3 text-center">Empty</th>
                    <th class="py-2.5 px-3 text-center">Docs</th>
                  </tr>
                </thead>
                <tbody id="itSummaryTableBody" class="divide-y divide-black/5 dark:divide-white/5">
                  <!-- Populated via ctldrive-index.js -->
                </tbody>
              </table>
            </div>
          </section>

          <!-- CE DEPARTMENT TABLE -->
          <section id="ceSectionWrapper" class="rounded-2xl border border-black/5 dark:border-white/10 bg-white/40 dark:bg-black/20 overflow-hidden">
            <div class="px-3.5 py-2.5 bg-violet-500/10 dark:bg-violet-500/15 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-violet-500"></span>
                <h2 class="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">CE Department</h2>
              </div>
              <span id="ceCountBadge" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-500/15 text-violet-700 dark:text-violet-300">0 records</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="bg-slate-100/95 dark:bg-slate-900/95 text-[10.5px] uppercase tracking-wider text-[var(--text-muted)] border-b border-black/10 dark:border-white/10">
                  <tr>
                    <th class="py-2.5 px-3">#</th>
                    <th class="py-2.5 px-3">Date</th>
                    <th class="py-2.5 px-3">Faculty</th>
                    <th class="py-2.5 px-3">Dept</th>
                    <th class="py-2.5 px-3">Folder</th>
                    <th class="py-2.5 px-3 text-center">Folders</th>
                    <th class="py-2.5 px-3 text-center">Non-Empty</th>
                    <th class="py-2.5 px-3 text-center">Empty</th>
                    <th class="py-2.5 px-3 text-center">Docs</th>
                  </tr>
                </thead>
                <tbody id="ceSummaryTableBody" class="divide-y divide-black/5 dark:divide-white/5">
                  <!-- Populated via ctldrive-index.js -->
                </tbody>
              </table>
            </div>
          </section>

        </div>

        <!-- 4. BOTTOM PAGINATION & METRICS FOOTER (Matches Report & Zero Student) -->
        <div class="pt-2 border-t border-black/5 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <span id="tableInfoText" class="font-semibold select-none">Loading records...</span>

            <div class="hidden sm:flex items-center gap-1.5 pl-3 border-l border-black/10 dark:border-white/10">
              <label for="pageSizeSelect" class="font-medium text-[11px] select-none">Rows:</label>
              <select
                id="pageSizeSelect"
                class="px-2 py-0.5 rounded-lg glass-pill font-bold text-xs text-[var(--text-primary)] border border-white/80 dark:border-white/10 focus:outline-none cursor-pointer"
              >
                <option value="10">10</option>
                <option value="20" selected>20</option>
                <option value="50">50</option>
                <option value="100">100</option>
                <option value="all">All</option>
              </select>
            </div>
          </div>

          <div id="paginationControls" class="flex items-center gap-1 shrink-0">
            <!-- Rendered dynamically via ctldrive-index.js -->
          </div>
        </div>

      </main>
    </div>
  </div>

  <script>
    window.APP_BASE_URL = '<?php echo function_exists("base_url") ? base_url("/") : "./"; ?>';
    window.PORTAL_BRAND_NAME = <?php echo json_encode(function_exists('get_portal_brand_name') ? get_portal_brand_name() : 'Engineering Dept CE & IT', JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?>;
    window.PORTAL_LOGO_URL = <?php echo json_encode(function_exists('v_asset') ? v_asset('assets/images/dashboard-logo.webp') : 'assets/images/dashboard-logo.webp', JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?>;
    window.PORTAL_FONT_FAMILY = <?php echo json_encode(function_exists('get_portal_font_config') ? (get_portal_font_config()['font_family'] ?? "'PT Serif', Georgia, 'Times New Roman', serif") : "'PT Serif', Georgia, 'Times New Roman', serif", JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?>;
    window.CTLDRIVE_INITIAL_RECORDS = <?php echo json_encode($records ?? [], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?>;
    window.CTLDRIVE_CAN_VIEW_ALL = <?php echo $canViewAll ? 'true' : 'false'; ?>;
  </script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/sidebar.js') : 'assets/js/sidebar.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/navbar.js') : 'assets/js/navbar.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/ctldrive-index.js') : 'assets/js/ctldrive-index.js'; ?>"></script>
</body>
</html>
