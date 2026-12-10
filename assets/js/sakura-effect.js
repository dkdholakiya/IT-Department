/**
 * Sakura Petals Effect Controller (@micman/sakura)
 * Department of CE & IT Portal
 *
 * Features:
 * - Independent from Winter Snowfall (own localStorage key & toggle buttons)
 * - Non-blocking pointer-events: none overlay container
 * - Disabled by default with persistent user preference in localStorage
 * - Seamless desktop and mobile navbar toggle button integration
 * - Background tab battery and CPU saver (auto-pauses on visibilitychange)
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'portal_sakura_active';
  const CONTAINER_ID = 'portal-sakura-container';

  // Read initial preference (DEFAULT: OFF)
  let isEnabled = (function () {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === null ? false : stored === 'true';
    } catch (e) {
      return false;
    }
  })();

  let container = null;
  let sakuraInstance = null;

  /**
   * Helper to dispatch portal toasts
   */
  function notify(msg, type = 'info') {
    if (typeof window.showPortalToast === 'function') {
      window.showPortalToast(msg, type);
    } else if (window.PortalToast && typeof window.PortalToast.show === 'function') {
      window.PortalToast.show(msg, type);
    }
  }

  /**
   * Create and mount non-blocking Sakura overlay container
   */
  function mountContainer() {
    if (container && document.body.contains(container)) return container;

    container = document.getElementById(CONTAINER_ID);
    if (!container) {
      container = document.createElement('div');
      container.id = CONTAINER_ID;
      container.setAttribute('aria-hidden', 'true');
      container.style.position = 'fixed';
      container.style.top = '0';
      container.style.left = '0';
      container.style.width = '100vw';
      container.style.height = '100vh';
      container.style.pointerEvents = 'none';
      container.style.overflow = 'hidden';
      container.style.zIndex = '99998';
      container.style.userSelect = 'none';
      document.body.appendChild(container);
    }

    return container;
  }

  /**
   * Start Sakura Petals Animation
   */
  function startSakura() {
    isEnabled = true;
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch (e) {}

    const el = mountContainer();
    updateUIButtons(true);

    if (typeof window.Sakura !== 'function') return;

    if (!sakuraInstance) {
      sakuraInstance = new window.Sakura('#' + CONTAINER_ID, {
        fallSpeed: 1.15,
        maxSize: 14,
        minSize: 9,
        delay: 320,
        colors: [
          {
            gradientColorStart: 'rgba(255, 183, 197, 0.9)',
            gradientColorEnd: 'rgba(255, 197, 208, 0.9)',
            gradientColorDegree: 120
          },
          {
            gradientColorStart: 'rgba(255, 158, 187, 0.85)',
            gradientColorEnd: 'rgba(255, 214, 224, 0.85)',
            gradientColorDegree: 120
          }
        ]
      });
    } else if (!el.dataset.sakuraAnimId) {
      sakuraInstance.start();
    }
  }

  /**
   * Stop Sakura Petals Animation and Clear Petals
   */
  function stopSakura() {
    isEnabled = false;
    try {
      localStorage.setItem(STORAGE_KEY, 'false');
    } catch (e) {}

    if (sakuraInstance && container && container.dataset.sakuraAnimId) {
      sakuraInstance.stop(false);
    }

    if (container) {
      const petals = container.getElementsByClassName('sakura');
      while (petals.length > 0) {
        petals[0].parentNode.removeChild(petals[0]);
      }
    }

    updateUIButtons(false);
  }

  /**
   * Toggle Sakura State
   */
  function toggleSakura() {
    if (isEnabled) {
      stopSakura();
      notify('🌸 Sakura Petals Effect Paused');
    } else {
      startSakura();
      notify('🌸 Sakura Petals Effect Enabled');
    }
  }

  /**
   * Synchronize UI Button Appearance (Desktop & Mobile)
   */
  function updateUIButtons(active) {
    const desktopBtn = document.getElementById('sakuraToggleBtn');
    const mobileBtn = document.getElementById('mobileSakuraToggleBtn');
    const desktopDot = document.getElementById('sakuraActiveDot');
    const mobileDot = document.getElementById('mobileSakuraActiveDot');
    const desktopIcon = document.getElementById('sakuraIcon');

    if (desktopDot) {
      desktopDot.style.opacity = active ? '1' : '0';
      desktopDot.style.transform = active ? 'scale(1)' : 'scale(0)';
    }
    if (mobileDot) {
      mobileDot.style.opacity = active ? '1' : '0';
      mobileDot.style.transform = active ? 'scale(1)' : 'scale(0)';
    }

    const titleText = active
      ? 'Sakura Petals: Active (Click to Pause)'
      : 'Sakura Petals: Paused (Click to Enable)';

    if (desktopBtn) {
      desktopBtn.title = titleText;
      desktopBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) {
        desktopBtn.classList.add('text-pink-500', 'dark:text-pink-300');
      } else {
        desktopBtn.classList.remove('text-pink-500', 'dark:text-pink-300');
      }
    }

    if (mobileBtn) {
      mobileBtn.title = titleText;
      mobileBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) {
        mobileBtn.classList.add('text-pink-500', 'dark:text-pink-300');
      } else {
        mobileBtn.classList.remove('text-pink-500', 'dark:text-pink-300');
      }
    }

    if (desktopIcon) {
      desktopIcon.classList.add('rotate-45');
      setTimeout(() => desktopIcon.classList.remove('rotate-45'), 260);
    }
  }

  /**
   * Bind Event Listeners to Navbar Buttons
   */
  function bindButtons() {
    const desktopBtn = document.getElementById('sakuraToggleBtn');
    const mobileBtn = document.getElementById('mobileSakuraToggleBtn');

    if (desktopBtn && !desktopBtn.__sakuraBound) {
      desktopBtn.__sakuraBound = true;
      desktopBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSakura();
      });
    }

    if (mobileBtn && !mobileBtn.__sakuraBound) {
      mobileBtn.__sakuraBound = true;
      mobileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSakura();
      });
    }

    updateUIButtons(isEnabled);
  }

  /**
   * Pause/Resume on Tab Visibility Change
   */
  function setupEvents() {
    document.addEventListener('visibilitychange', () => {
      if (!sakuraInstance || !container) return;
      if (document.hidden) {
        if (container.dataset.sakuraAnimId) {
          sakuraInstance.stop(true);
        }
      } else if (isEnabled && !container.dataset.sakuraAnimId) {
        sakuraInstance.start();
      }
    });
  }

  /**
   * Engine Bootstrap
   */
  function init() {
    setupEvents();
    bindButtons();

    if (isEnabled) {
      startSakura();
    }
  }

  window.PortalSakura = {
    start: startSakura,
    stop: stopSakura,
    toggle: toggleSakura,
    isEnabled: () => isEnabled,
    updateUI: () => updateUIButtons(isEnabled),
    bindButtons: bindButtons
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

