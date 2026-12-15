/**
 * Shared Top Navigation Bar Controller
 * Department of CE & IT — Smart Management Dashboard & Academic Portal
 *
 * Controls:
 * - Mobile user menu downside collapsible tray (#mobileSearchContainer)
 * - Theme Switcher (Dark Glass / Light Glass)
 * - Color Studio Palette Chooser (transforms accent colors live across the portal)
 * - Notifications popover and alerts
 * - Synchronized desktop & mobile search with 'portal:search' event
 * - Voice assistant command mock
 */

(function () {
  'use strict';

  // --- STATE ---
  const navbarState = {
    theme: localStorage.getItem('portal_theme') || 'dark',
    primaryHex: localStorage.getItem('portal_theme_color') || '#7C3AED',
    mobileUserTrayOpen: false
  };

  // --- 1. TOAST HELPER (Delegates to Universal Top-Right Bootstrap 5 Toast Engine) ---
  function showPortalToast(message, type, options) {
    if (window.PortalToast && typeof window.PortalToast.show === 'function') {
      return window.PortalToast.show(message, type, options);
    }
    if (typeof window.showToast === 'function' && window.showToast !== showPortalToast) {
      return window.showToast(message, type, options);
    }
  }
  window.showPortalToast = showPortalToast;

  // --- 2. COLOR STUDIO CONTROLLER ---
  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const num = parseInt(hex, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function adjustBrightness(hex, percent) {
    const rgb = hexToRgb(hex);
    const r = Math.min(255, Math.max(0, Math.round(rgb.r * (1 + percent / 100))));
    const g = Math.min(255, Math.max(0, Math.round(rgb.g * (1 + percent / 100))));
    const b = Math.min(255, Math.max(0, Math.round(rgb.b * (1 + percent / 100))));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function applyCustomColorPalette(hex) {
    if (!hex) return;
    navbarState.primaryHex = hex;
    localStorage.setItem('portal_theme_color', hex);

    const rgb = hexToRgb(hex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const darkShade = adjustBrightness(hex, -22);
    const lightShade = adjustBrightness(hex, 28);
    const root = document.documentElement;

    const darkRoleColor = hslToHex(hsl.h, Math.min(85, hsl.s), 18);
    const lightRoleColor = hslToHex(hsl.h, Math.min(90, hsl.s), 72);
    root.style.setProperty('--color-primary', hex);
    root.style.setProperty('--color-primary-dark', darkShade);
    root.style.setProperty('--color-primary-light', lightShade);
    root.style.setProperty('--color-primary-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
    root.style.setProperty('--text-accent', navbarState.theme === 'dark' ? lightShade : darkShade);
    root.style.setProperty('--text-role', navbarState.theme === 'dark' ? lightRoleColor : darkRoleColor);
    root.style.setProperty('--sidebar-active-bg', hex);
    root.style.setProperty('--bar-active', hex);

    // Dynamic High-Definition Glass Borders & Card/Button Outlines
    const isDark = navbarState.theme === 'dark';
    const borderAlpha = isDark ? 0.44 : 0.36;
    const borderStrongAlpha = isDark ? 0.65 : 0.52;
    const borderLightAlpha = isDark ? 0.25 : 0.18;
    root.style.setProperty('--glass-border', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${borderAlpha})`);
    root.style.setProperty('--glass-border-strong', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${borderStrongAlpha})`);
    root.style.setProperty('--glass-border-light', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${borderLightAlpha})`);
    root.style.setProperty('--card-outline-color', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${borderAlpha})`);
    root.style.setProperty('--btn-outline-color', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${borderStrongAlpha})`);
    root.style.setProperty('--glass-shadow', isDark
      ? '0 16px 38px -6px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06)'
      : `0 10px 28px -6px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16), 0 2px 8px -1px rgba(10, 9, 9, 0.04)`);

    // Dynamic Ambient Mesh Wallpaper Colors
    if (navbarState.theme === 'dark') {
      root.style.setProperty('--bg-mesh-1', '#050507');
      root.style.setProperty('--bg-mesh-2', '#08080C');
      root.style.setProperty('--bg-mesh-3', '#000000');
      root.style.setProperty('--bg-mesh-4', '#0A0A0F');
    } else {
      root.style.setProperty('--bg-mesh-1', hslToHex((hsl.h + 45) % 360, 52, 86));
      root.style.setProperty('--bg-mesh-2', hslToHex(hsl.h, 48, 85));
      root.style.setProperty('--bg-mesh-3', hslToHex(hsl.h, 38, 95));
      root.style.setProperty('--bg-mesh-4', hslToHex(hsl.h, 55, 82));
    }

    // AI Assistant shiny gradient
    const aiTop = hslToHex(hsl.h, 95, 92);
    const aiMid = hslToHex(hsl.h, 92, 64);
    const aiBot = hslToHex(hsl.h, 85, 46);
    root.style.setProperty('--ai-btn-grad', `linear-gradient(180deg, ${aiTop} 0%, ${aiMid} 48%, ${aiBot} 100%)`);
    root.style.setProperty('--ai-btn-shadow', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.38)`);

    // Update Color Studio UI elements
    const activeDot = document.getElementById('activeColorDot');
    if (activeDot) activeDot.style.backgroundColor = hex;

    const mobileActiveDot = document.getElementById('mobileActiveColorDot');
    if (mobileActiveDot) mobileActiveDot.style.backgroundColor = hex;

    const readout = document.getElementById('activeHexReadout');
    if (readout) readout.textContent = `Active Palette: ${hex.toUpperCase()}`;

    const customPicker = document.getElementById('desktopCustomColorInput');
    if (customPicker) customPicker.value = hex;

    const mobileCustomPicker = document.getElementById('mobileCustomColorInput');
    if (mobileCustomPicker) mobileCustomPicker.value = hex;

    // Highlight active preset ring and show centered checkmark
    document.querySelectorAll('.color-preset-btn').forEach(btn => {
      const match = btn.getAttribute('data-theme-color')?.toLowerCase() === hex.toLowerCase();
      btn.classList.toggle('ring-2', match);
      btn.classList.toggle('ring-offset-1', match);
      btn.classList.toggle('ring-current', match);
      btn.classList.add('flex', 'items-center', 'justify-center');
      if (match) {
        btn.innerHTML = `<svg class="w-4 h-4 text-white block pointer-events-none" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>`;
      } else {
        btn.innerHTML = '';
      }
    });

    window.dispatchEvent(new CustomEvent('portal:theme-color-changed', {
      detail: { hex, rgb, darkShade, lightShade }
    }));
  }
  window.applyCustomColorPalette = applyCustomColorPalette;

  // --- 3. THEME CONTROLLER (Light / Dark Glass) ---
  function applyTheme(mode) {
    navbarState.theme = mode === 'dark' ? 'dark' : 'light';
    localStorage.setItem('portal_theme', navbarState.theme);

    document.body.classList.toggle('theme-dark', navbarState.theme === 'dark');
    document.documentElement.classList.toggle('dark', navbarState.theme === 'dark');
    document.documentElement.style.colorScheme = navbarState.theme;

    const isDark = navbarState.theme === 'dark';

    // 1. Update Desktop Single Toggle Button (Shows Moon in Light Mode; Shows Sun in Dark Mode)
    const desktopToggleBtn = document.getElementById('themeToggleBtn');
    const moonIcon = document.getElementById('themeMoonIcon');
    const sunIcon = document.getElementById('themeSunIcon');
    if (desktopToggleBtn) {
      desktopToggleBtn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
    if (moonIcon && sunIcon) {
      if (isDark) {
        moonIcon.classList.add('hidden');
        sunIcon.classList.remove('hidden');
      } else {
        moonIcon.classList.remove('hidden');
        sunIcon.classList.add('hidden');
      }
    }

    // 2. Update Mobile Single Toggle Button
    const mobileToggleBtn = document.getElementById('mobileThemeToggleBtn');
    const mobileMoonIcon = document.getElementById('mobileThemeMoonIcon');
    const mobileSunIcon = document.getElementById('mobileThemeSunIcon');
    if (mobileToggleBtn) {
      mobileToggleBtn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
    if (mobileMoonIcon && mobileSunIcon) {
      if (isDark) {
        mobileMoonIcon.classList.add('hidden');
        mobileSunIcon.classList.remove('hidden');
      } else {
        mobileMoonIcon.classList.remove('hidden');
        mobileSunIcon.classList.add('hidden');
      }
    }

    // 3. Backward compatibility for any dual-button elements
    const activeBtnClass = 'w-8 h-8 rounded-full flex items-center justify-center bg-white text-[#0A0909] shadow-sm transition';
    const inactiveBtnClass = 'w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition';

    ['themeLightBtn', 'mobileThemeLightBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.className = (!isDark) ? activeBtnClass : inactiveBtnClass;
    });

    ['themeDarkBtn', 'mobileThemeDarkBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.className = (isDark) ? activeBtnClass : inactiveBtnClass;
    });

    applyCustomColorPalette(navbarState.primaryHex);

    window.dispatchEvent(new CustomEvent('portal:theme-mode-changed', {
      detail: { theme: navbarState.theme }
    }));
  }
  window.applyTheme = applyTheme;

  // --- 4. INITIALIZATION ---
  function initNavbar() {
    // 1. Initial theme & color bootstrap
    applyTheme(navbarState.theme);
    applyCustomColorPalette(navbarState.primaryHex);

    // 2. Mobile User Menu Tray Toggle (#mobileUserMenuBtn)
    const mobileUserMenuBtn = document.getElementById('mobileUserMenuBtn');
    const mobileSearchContainer = document.getElementById('mobileSearchContainer');
    const mobileUserMenuChevron = document.getElementById('mobileUserMenuChevron');

    if (mobileUserMenuBtn && mobileSearchContainer) {
      mobileUserMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        navbarState.mobileUserTrayOpen = !navbarState.mobileUserTrayOpen;
        mobileSearchContainer.classList.toggle('hidden', !navbarState.mobileUserTrayOpen);
        if (mobileUserMenuChevron) {
          mobileUserMenuChevron.classList.toggle('rotate-180', navbarState.mobileUserTrayOpen);
        }
        // Close popovers if open
        document.getElementById('colorPickerPopover')?.classList.add('hidden');
        document.getElementById('notificationsPopover')?.classList.add('hidden');
      });
    }

    // 3. Theme switch buttons (Single Toggle + Dual button backward compatibility)
    function handleThemeToggle() {
      const nextTheme = navbarState.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      showPortalToast(nextTheme === 'dark' ? 'Switched to Dark Glass Mode' : 'Switched to Glass Light Mode');
    }

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', handleThemeToggle);
    }

    const mobileThemeToggleBtn = document.getElementById('mobileThemeToggleBtn');
    if (mobileThemeToggleBtn) {
      mobileThemeToggleBtn.addEventListener('click', handleThemeToggle);
    }

    const themeLightBtn = document.getElementById('themeLightBtn');
    const themeDarkBtn = document.getElementById('themeDarkBtn');
    const mobileThemeLightBtn = document.getElementById('mobileThemeLightBtn');
    const mobileThemeDarkBtn = document.getElementById('mobileThemeDarkBtn');

    if (themeLightBtn) themeLightBtn.addEventListener('click', () => { applyTheme('light'); showPortalToast('Switched to Glass Light Mode'); });
    if (themeDarkBtn) themeDarkBtn.addEventListener('click', () => { applyTheme('dark'); showPortalToast('Switched to Dark Glass Mode'); });
    if (mobileThemeLightBtn) mobileThemeLightBtn.addEventListener('click', () => { applyTheme('light'); showPortalToast('Switched to Glass Light Mode'); });
    if (mobileThemeDarkBtn) mobileThemeDarkBtn.addEventListener('click', () => { applyTheme('dark'); showPortalToast('Switched to Dark Glass Mode'); });

    // 4. Color Studio Popover & Buttons
    const colorPickerToggleBtn = document.getElementById('colorPickerToggleBtn');
    const colorPickerPopover = document.getElementById('colorPickerPopover');
    const customColorInput = document.getElementById('desktopCustomColorInput');
    const mobileCustomColorInput = document.getElementById('mobileCustomColorInput');

    function toggleColorStudioPopover(e) {
      e.preventDefault();
      e.stopPropagation();
      if (colorPickerPopover) {
        colorPickerPopover.classList.toggle('hidden');
      }
      document.getElementById('notificationsPopover')?.classList.add('hidden');
    }

    if (colorPickerToggleBtn) {
      colorPickerToggleBtn.addEventListener('click', toggleColorStudioPopover);
    }

    if (customColorInput) {
      ['input', 'change'].forEach(evt => {
        customColorInput.addEventListener(evt, (e) => {
          applyCustomColorPalette(e.target.value);
        });
      });
    }

    if (mobileCustomColorInput) {
      ['input', 'change'].forEach(evt => {
        mobileCustomColorInput.addEventListener(evt, (e) => {
          applyCustomColorPalette(e.target.value);
        });
      });
    }

    document.querySelectorAll('.color-preset-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const color = btn.getAttribute('data-theme-color');
        if (color) {
          applyCustomColorPalette(color);
          showPortalToast(`Applied Palette: ${color.toUpperCase()}`);
        }
      });
    });

    // 5. Notifications Popover
    const notificationsBtn = document.getElementById('notificationsBtn');
    const mobileNotifBtn = document.getElementById('mobileNotifBtn');
    const notificationsPopover = document.getElementById('notificationsPopover');
    const markAllReadBtn = document.getElementById('markAllReadBtn');

    function toggleNotifications(e) {
      e.stopPropagation();
      if (notificationsPopover) notificationsPopover.classList.toggle('hidden');
      if (colorPickerPopover) colorPickerPopover.classList.add('hidden');
    }

    if (notificationsBtn) notificationsBtn.addEventListener('click', toggleNotifications);
    if (mobileNotifBtn) mobileNotifBtn.addEventListener('click', toggleNotifications);

    if (markAllReadBtn) {
      markAllReadBtn.addEventListener('click', () => {
        const notifBadge = document.getElementById('notifBadge');
        const notifCountPill = document.getElementById('notifCountPill');
        if (notifBadge) notifBadge.classList.add('hidden');
        if (notifCountPill) {
          notifCountPill.textContent = '0 New';
          notifCountPill.className = 'px-2 py-0.5 text-[11px] font-bold rounded-full bg-black/5 dark:bg-white/10 text-[var(--text-muted)]';
        }
        showPortalToast('All notifications marked as read');
      });
    }

    // 6. Search Input Synchronizer (Desktop & Mobile)
    const dashboardSearchInput = document.getElementById('dashboardSearchInput');
    const mobileSearchInput = document.getElementById('mobileSearchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');

    function broadcastSearch(query) {
      if (clearSearchBtn) {
        clearSearchBtn.classList.toggle('hidden', query.length === 0);
      }
      window.dispatchEvent(new CustomEvent('portal:search', { detail: { query } }));
    }

    if (dashboardSearchInput) {
      dashboardSearchInput.addEventListener('input', (e) => {
        const q = e.target.value;
        if (mobileSearchInput) mobileSearchInput.value = q;
        broadcastSearch(q);
      });
    }

    if (mobileSearchInput) {
      mobileSearchInput.addEventListener('input', (e) => {
        const q = e.target.value;
        if (dashboardSearchInput) dashboardSearchInput.value = q;
        broadcastSearch(q);
      });
    }

    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        if (dashboardSearchInput) dashboardSearchInput.value = '';
        if (mobileSearchInput) mobileSearchInput.value = '';
        broadcastSearch('');
        dashboardSearchInput?.focus();
      });
    }

    // 7. Voice Command Mock & Navbar NEXZI fallback navigation on non-dashboard pages
    ['voiceCommandBtn', 'mobileVoiceBtn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', () => {
          showPortalToast('🎙️ NEXZI Voice Assistant: Listening for commands...');
        });
      }
    });
    ['aiAssistantBtn', 'mobileAiAssistantBtn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn && !document.getElementById('nexziAiModal')) {
        btn.addEventListener('click', () => {
          const href = btn.getAttribute('data-nexzi-href');
          if (href) window.location.href = href;
        });
      }
    });

    // 8. Dismiss popovers when clicking outside
    document.addEventListener('click', (e) => {
      if (notificationsPopover && !notificationsPopover.contains(e.target) && e.target !== notificationsBtn && e.target !== mobileNotifBtn) {
        notificationsPopover.classList.add('hidden');
      }
      if (colorPickerPopover && !colorPickerPopover.contains(e.target) &&
        e.target !== colorPickerToggleBtn && !colorPickerToggleBtn?.contains(e.target)) {
        colorPickerPopover.classList.add('hidden');
      }
    });

    // 9. 24-Hour Session Expiration Monitor
    initSessionExpirationMonitor();
  }

  // --- 8. 24-HOUR SESSION EXPIRATION MONITOR ---
  function initSessionExpirationMonitor() {
    if (!window.PORTAL_SESSION_EXPIRES_AT || typeof window.PORTAL_SESSION_EXPIRES_AT !== 'number') return;

    function checkExpiration() {
      const nowSec = Math.floor(Date.now() / 1000);
      if (nowSec >= window.PORTAL_SESSION_EXPIRES_AT) {
        clearInterval(sessionCheckTimer);
        if (window.showPortalToast) {
          window.showPortalToast('Your login session has expired after 24 hours. Redirecting to login...', 'warning');
        }
        setTimeout(() => {
          const base = window.APP_BASE_URL || window.portalBaseUrl || './';
          const cleanBase = base.endsWith('/') ? base : base + '/';
          window.location.href = cleanBase + 'login?notice=session_expired';
        }, 1200);
      }
    }

    // Check periodically every 30 seconds
    const sessionCheckTimer = setInterval(checkExpiration, 30000);

    // Also check immediately when tab gains focus or becomes visible
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkExpiration();
    });
    window.addEventListener('focus', checkExpiration);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavbar);
  } else {
    initNavbar();
  }
})();

