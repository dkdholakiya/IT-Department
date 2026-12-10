<?php
/**
 * Shared Dashboard & Modern Theme Head Partial
 * Department of CE & IT Portal
 *
 * Variables supported:
 * @var string|null       $page_title   Page title
 * @var string|null       $body_class   CSS classes for <body> tag
 * @var string|null       $extra_head   Extra HTML (scripts, meta, inline styles) inside <head>
 * @var array|string|null $page_css     Optional extra CSS files to load
 * @var bool|null         $include_body Whether to output <body> tag (defaults to true)
 */

$defaultPortalTitle = function_exists('get_portal_brand_name') ? get_portal_brand_name() : 'Engineering Dept CE & IT';
$title = $page_title ?? $defaultPortalTitle;
$bodyClass = $body_class ?? 'antialiased selection:bg-[var(--color-primary)] selection:text-white lg:h-screen lg:w-screen lg:overflow-hidden';
$includeBody = $include_body ?? true;

// Optional extra css
$cssList = [];
if (!empty($page_css)) {
    $cssList = is_array($page_css) ? $page_css : [$page_css];
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title><?php echo htmlspecialchars($title, ENT_QUOTES, 'UTF-8'); ?></title>

  <!-- Immediate Theme & Dynamic Color Preloader (Eliminates Flash of Default Theme / Lime Green on Refresh) -->
  <script>
    (function() {
      try {
        var u = new URL(window.location.href);
        if (u.searchParams.has('i')) {
          u.searchParams.delete('i');
          var clean = u.pathname + (u.search ? u.search : '') + u.hash;
          window.history.replaceState({}, document.title, clean);
        }
      } catch (e) {}

      try {
        var theme = localStorage.getItem('portal_theme') || 'dark';
        if (theme === 'light') {
          document.documentElement.classList.remove('dark');
          document.documentElement.style.colorScheme = 'light';
        } else {
          document.documentElement.classList.add('dark');
          document.documentElement.style.colorScheme = 'dark';
        }

        var hex = localStorage.getItem('portal_theme_color') || '#7C3AED';
        if (hex) {
          var clean = hex.replace('#', '');
          if (clean.length === 3) clean = clean.split('').map(function(c) { return c + c; }).join('');
          var num = parseInt(clean, 16);
          var r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;

          var rN = r / 255, gN = g / 255, bN = b / 255;
          var max = Math.max(rN, gN, bN), min = Math.min(rN, gN, bN);
          var h = 0, s = 0, l = (max + min) / 2;
          if (max !== min) {
            var d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
              case rN: h = (gN - bN) / d + (gN < bN ? 6 : 0); break;
              case gN: h = (bN - rN) / d + 2; break;
              case bN: h = (rN - gN) / d + 4; break;
            }
            h /= 6;
          }
          var hue = Math.round(h * 360);

          function hslToHex(h, s, l) {
            h = ((h % 360) + 360) % 360;
            s = Math.max(0, Math.min(100, s)) / 100;
            l = Math.max(0, Math.min(100, l)) / 100;
            var c = (1 - Math.abs(2 * l - 1)) * s;
            var x = c * (1 - Math.abs((h / 60) % 2 - 1));
            var m = l - c / 2;
            var rP = 0, gP = 0, bP = 0;
            if (h < 60) { rP = c; gP = x; }
            else if (h < 120) { rP = x; gP = c; }
            else if (h < 180) { gP = c; bP = x; }
            else if (h < 240) { gP = x; bP = c; }
            else if (h < 300) { rP = x; bP = c; }
            else { rP = c; bP = x; }
            function toHex(v) { return Math.round((v + m) * 255).toString(16).padStart(2, '0'); }
            return '#' + toHex(rP) + toHex(gP) + toHex(bP);
          }

          function adjustBrightness(percent) {
            var rB = Math.min(255, Math.max(0, Math.round(r * (1 + percent / 100))));
            var gB = Math.min(255, Math.max(0, Math.round(g * (1 + percent / 100))));
            var bB = Math.min(255, Math.max(0, Math.round(b * (1 + percent / 100))));
            return '#' + ((1 << 24) + (rB << 16) + (gB << 8) + bB).toString(16).slice(1);
          }

          var darkShade = adjustBrightness(-22);
          var lightShade = adjustBrightness(28);
          var aiTop = hslToHex(hue, 95, 92);
          var aiMid = hslToHex(hue, 92, 64);
          var aiBot = hslToHex(hue, 85, 46);

          var root = document.documentElement;
          root.style.setProperty('--color-primary', hex);
          root.style.setProperty('--color-primary-dark', darkShade);
          root.style.setProperty('--color-primary-light', lightShade);
          root.style.setProperty('--color-primary-rgb', r + ', ' + g + ', ' + b);
          root.style.setProperty('--sidebar-active-bg', hex);
          root.style.setProperty('--bar-active', hex);
          root.style.setProperty('--ai-btn-grad', 'linear-gradient(180deg, ' + aiTop + ' 0%, ' + aiMid + ' 48%, ' + aiBot + ' 100%)');
          root.style.setProperty('--ai-btn-shadow', 'rgba(' + r + ', ' + g + ', ' + b + ', 0.38)');

          var isDark = theme === 'dark';
          var borderAlpha = isDark ? 0.44 : 0.36;
          var borderStrongAlpha = isDark ? 0.65 : 0.52;
          var borderLightAlpha = isDark ? 0.25 : 0.18;
          root.style.setProperty('--glass-border', 'rgba(' + r + ', ' + g + ', ' + b + ', ' + borderAlpha + ')');
          root.style.setProperty('--glass-border-strong', 'rgba(' + r + ', ' + g + ', ' + b + ', ' + borderStrongAlpha + ')');
          root.style.setProperty('--glass-border-light', 'rgba(' + r + ', ' + g + ', ' + b + ', ' + borderLightAlpha + ')');
          root.style.setProperty('--card-outline-color', 'rgba(' + r + ', ' + g + ', ' + b + ', ' + borderAlpha + ')');
          root.style.setProperty('--btn-outline-color', 'rgba(' + r + ', ' + g + ', ' + b + ', ' + borderStrongAlpha + ')');
          root.style.setProperty('--glass-shadow', isDark 
            ? '0 16px 38px -6px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06)' 
            : '0 10px 28px -6px rgba(' + r + ', ' + g + ', ' + b + ', 0.16), 0 2px 8px -1px rgba(10, 9, 9, 0.04)');

          if (isDark) {
            root.style.setProperty('--bg-mesh-1', '#050507');
            root.style.setProperty('--bg-mesh-2', '#08080C');
            root.style.setProperty('--bg-mesh-3', '#000000');
            root.style.setProperty('--bg-mesh-4', '#0A0A0F');
          } else if (hex.toUpperCase() !== '#10B981') {
            root.style.setProperty('--bg-mesh-1', hslToHex((hue + 45) % 360, 52, 86));
            root.style.setProperty('--bg-mesh-2', hslToHex(hue, 48, 85));
            root.style.setProperty('--bg-mesh-3', hslToHex(hue, 38, 95));
            root.style.setProperty('--bg-mesh-4', hslToHex(hue, 55, 82));
          }
        }
      } catch (e) {}
    })();
  </script>

  <!-- Immediate Desktop Sidebar State Preloader (Eliminates Sidebar Delayed Expansion / Flash on Refresh) -->
  <script>
    (function() {
      try {
        var desktopMode = localStorage.getItem('portal_sidebar_desktop_mode');
        if (window.innerWidth >= 1024) {
          if (desktopMode === 'expanded') {
            document.documentElement.classList.add('sidebar-desktop-expanded', 'sidebar-no-transition');
          } else if (desktopMode === 'hidden') {
            document.documentElement.classList.add('sidebar-desktop-hidden', 'sidebar-no-transition');
          }
        }
      } catch (e) {}
    })();
  </script>

  <!-- High-Definition Dynamic Favicons -->
  <link rel="icon" type="image/png" sizes="64x64" href="<?php echo function_exists('v_asset') ? v_asset('assets/images/favicon-64x64.png') : 'assets/images/favicon-64x64.png'; ?>">
  <link rel="shortcut icon" type="image/png" href="<?php echo function_exists('v_asset') ? v_asset('assets/images/favicon-64x64.png') : 'assets/images/favicon-64x64.png'; ?>">
  <link rel="icon" type="image/svg+xml" href="<?php echo function_exists('v_asset') ? v_asset('assets/images/favicon.svg') : 'assets/images/favicon.svg'; ?>">
  <link rel="icon" type="image/png" sizes="32x32" href="<?php echo function_exists('v_asset') ? v_asset('assets/images/favicon-32x32.png') : 'assets/images/favicon-32x32.png'; ?>">

  <!-- Tailwind CSS Offline Standalone Engine -->
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/vendor/tailwindcss/tailwind.min.js') : 'assets/vendor/tailwindcss/tailwind.min.js'; ?>"></script>
  <script>
    tailwind.config = {
      darkMode: 'class'
    };
  </script>

  <!-- Offline Unified Fonts (Single Source of Truth) -->
  <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset('assets/css/local-fonts.css') : 'assets/css/local-fonts.css'; ?>">

  <!-- Core Modular Layout & Theme Stylesheets (Shared Across All Portal Pages) -->
  <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset('assets/css/theme.css') : 'assets/css/theme.css'; ?>">
  <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset('assets/css/navbar.css') : 'assets/css/navbar.css'; ?>">
  <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset('assets/css/sidebar.css') : 'assets/css/sidebar.css'; ?>">
  <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset('assets/css/toast.css') : 'assets/css/toast.css'; ?>">

  <!-- Universal Toast Notification System Engine (Bootstrap 5 Toast Top-Right) -->
  <script>
    window.PORTAL_LOGO_URL = '<?php echo function_exists("v_asset") ? v_asset("assets/images/favicon-64x64.png") : "assets/images/favicon-64x64.png"; ?>';
  </script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/toast.js') : 'assets/js/toast.js'; ?>"></script>

  <!-- Winter Snowfall Canvas Engine & Controller (Default: ON, Non-blocking pointer-events) -->
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/snowfall.js') : 'assets/js/snowfall.js'; ?>"></script>

  <!-- Sakura Petals Effect (@micman/sakura, Default: ON, Non-blocking pointer-events) -->
  <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset('assets/vendor/sakura/sakura.min.css') : 'assets/vendor/sakura/sakura.min.css'; ?>">
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/vendor/sakura/sakura.min.js') : 'assets/vendor/sakura/sakura.min.js'; ?>"></script>
  <script src="<?php echo function_exists('v_asset') ? v_asset('assets/js/sakura-effect.js') : 'assets/js/sakura-effect.js'; ?>"></script>

  <!-- Global Typography (Single Source of Truth) -->
  <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset('assets/css/font.css') : 'assets/css/font.css'; ?>">
  <script>
    window.PORTAL_FONT_CONFIG = <?php echo json_encode(function_exists('get_portal_font_config') ? get_portal_font_config() : ['font_family' => "'PT Serif', Georgia, 'Times New Roman', serif"]); ?>;
    window.PORTAL_FONT_FAMILY = window.PORTAL_FONT_CONFIG.font_family;
  </script>

  <!-- Page-Specific Stylesheets (e.g. dashboard.css, calendar.css) -->
  <?php foreach ($cssList as $css): ?>
    <?php if (preg_match('#^(https?:)?//#', $css)): ?>
      <link rel="stylesheet" href="<?php echo htmlspecialchars($css); ?>">
    <?php else: ?>
      <link rel="stylesheet" href="<?php echo function_exists('v_asset') ? v_asset($css) : $css; ?>">
    <?php endif; ?>
  <?php endforeach; ?>

  <!-- Extra Head Elements -->
  <?php if (!empty($extra_head)): ?>
    <?php echo $extra_head; ?>
  <?php endif; ?>
  <?php if (defined('IMP_SESSION_TOKEN')): ?>
  <script>
    (function() {
      var impToken = <?php echo json_encode(IMP_SESSION_TOKEN); ?>;
      try { sessionStorage.setItem('_imp_token', impToken); } catch(e) {}

      function appendImp(urlStr) {
        try {
          var u = new URL(urlStr, window.location.href);
          if (u.origin !== window.location.origin) return urlStr;
          if (!u.searchParams.has('_imp')) {
            u.searchParams.set('_imp', impToken);
          }
          return u.toString();
        } catch(e) { return urlStr; }
      }

      if (window.fetch) {
        var origFetch = window.fetch;
        window.fetch = function(input, init) {
          init = init || {};
          var headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined) || {});
          if (!headers.has('X-Imp-Token')) {
            headers.set('X-Imp-Token', impToken);
          }
          init.headers = headers;
          return origFetch.call(this, input, init);
        };
      }

      var origXhrOpen = XMLHttpRequest.prototype.open;
      var origXhrSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function(method, url) {
        this._impUrl = url;
        return origXhrOpen.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function() {
        try { this.setRequestHeader('X-Imp-Token', impToken); } catch(e) {}
        return origXhrSend.apply(this, arguments);
      };

      document.addEventListener('click', function(e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        var href = a.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:')) return;
        var updated = appendImp(href);
        if (updated !== href) a.setAttribute('href', updated);
      }, true);

      document.addEventListener('submit', function(e) {
        var form = e.target;
        if (!form || form.tagName !== 'FORM') return;
        if (!form.querySelector('input[name="_imp"]')) {
          var inp = document.createElement('input');
          inp.type = 'hidden';
          inp.name = '_imp';
          inp.value = impToken;
          form.appendChild(inp);
        }
      }, true);
    })();
  </script>
  <?php endif; ?>
</head>
<?php if ($includeBody): ?>
<body class="<?php echo htmlspecialchars($bodyClass); ?>">
  <script>
    try {
      if ((localStorage.getItem('portal_theme') || 'dark') === 'dark') {
        document.body.classList.add('theme-dark');
      }
    } catch(e) {}
  </script>
  <?php
  // Check and dispatch PHP session flash notifications if present
  if (session_status() === PHP_SESSION_NONE) { @session_start(); }
  $flashMsg = $_SESSION['flash_message'] ?? $_SESSION['flash_success'] ?? $_SESSION['flash_error'] ?? null;
  $flashType = isset($_SESSION['flash_error']) ? 'error' : (isset($_SESSION['flash_success']) ? 'success' : 'theme');
  if ($flashMsg) {
      unset($_SESSION['flash_message'], $_SESSION['flash_success'], $_SESSION['flash_error']);
      echo '<script>window.addEventListener("DOMContentLoaded", function() { if (window.PortalToast) { window.PortalToast.show(' . json_encode($flashMsg) . ', ' . json_encode($flashType) . '); } });</script>';
  }
  ?>
<?php endif; ?>
