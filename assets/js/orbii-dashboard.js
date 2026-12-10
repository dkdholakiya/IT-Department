/**
 * Dashboard 3D AI Model (Orbii) & Theme-Synced Hexagonal Background
 * Automatically syncs background, hex grid, radial bloom, and 3D robot colors
 * with the portal's Dark/Light mode and custom accent color (--color-primary).
 */
(function () {
  'use strict';

  function initOrbiiDashboard() {
    const container = document.getElementById('canvas-container');
    const hexCanvas = document.getElementById('hex-canvas');
    if (!container || typeof THREE === 'undefined') return;

    // ------------------------------------------
    // 1. THEME & COLOR PALETTE HELPERS
    // ------------------------------------------
    function parseHexToRgb(hex) {
      if (!hex || typeof hex !== 'string') return { r: 124, g: 58, b: 237 };
      let clean = hex.replace('#', '').trim();
      if (clean.length === 3) {
        clean = clean.split('').map(c => c + c).join('');
      }
      const num = parseInt(clean, 16);
      if (Number.isNaN(num)) return { r: 124, g: 58, b: 237 };
      return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
      };
    }

    function readCssVar(name, fallback) {
      const val = getComputedStyle(document.documentElement).getPropertyValue(name);
      return val ? val.trim() : fallback;
    }

    function isDarkTheme() {
      return (
        document.documentElement.classList.contains('dark') ||
        document.body.classList.contains('theme-dark') ||
        (localStorage.getItem('portal_theme') || 'dark') === 'dark'
      );
    }

    const themeState = {
      isDark: isDarkTheme(),
      primaryHex: localStorage.getItem('portal_theme_color') || '#7C3AED',
      lightHex: readCssVar('--color-primary-light', '#A78BFA') || '#A78BFA',
      darkHex: readCssVar('--color-primary-dark', '#5B21B6') || '#5B21B6',
      rgb: parseHexToRgb(localStorage.getItem('portal_theme_color') || '#7C3AED'),
      lightRgb: parseHexToRgb(readCssVar('--color-primary-light', '#A78BFA') || '#A78BFA')
    };

    function refreshThemeState(detail) {
      themeState.isDark = isDarkTheme();
      const hex = (detail && detail.hex) || localStorage.getItem('portal_theme_color') || '#7C3AED';
      themeState.primaryHex = hex;
      themeState.lightHex = (detail && detail.lightShade) || readCssVar('--color-primary-light', hex) || hex;
      themeState.darkHex = (detail && detail.darkShade) || readCssVar('--color-primary-dark', hex) || hex;
      themeState.rgb = parseHexToRgb(hex);
      themeState.lightRgb = parseHexToRgb(themeState.lightHex);
    }

    // ------------------------------------------
    // 2. INTERACTION & ANIMATION STATE
    // ------------------------------------------
    const cursorState = {
      x: 0.5,
      y: 0.45,
      targetX: 0.5,
      targetY: 0.45,
      rawPxX: window.innerWidth * 0.5,
      rawPxY: window.innerHeight * 0.45,
      isAngry: false,
      isHoveringInteractive: false
    };
    const customCursor = document.getElementById('custom-cursor');

    const animState = {
      rimColor1: new THREE.Color(themeState.lightHex),
      rimColor2: new THREE.Color(themeState.primaryHex),
      angryAmount: 0,
      targetReticle: 0,
      blinkAmount: 0,
      headRotX: 0,
      headRotY: 0,
      headRotZ: 0,
      eyeShiftX: 0,
      eyeShiftY: 0
    };

    let isNodding = false;
    let nodStartTime = 0;
    let angryTimeout = null;

    function triggerNod() {
      isNodding = true;
      nodStartTime = performance.now();
    }

    // ------------------------------------------
    // 3. THREE.JS 3D SCENE SETUP
    // ------------------------------------------
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 13.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, themeState.isDark ? 0.78 : 0.90);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, themeState.isDark ? 0.82 : 0.60);
    keyLight.position.set(4, 7, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 25;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      new THREE.Color(themeState.primaryHex),
      themeState.isDark ? 0.48 : 0.08
    );
    rimLight.position.set(-5, 2, -6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(
      new THREE.Color(themeState.lightHex),
      themeState.isDark ? 0.34 : 0.35
    );
    fillLight.position.set(6, -3, 5);
    scene.add(fillLight);

    // ------------------------------------------
    // 4. FLOOR SHADOW DISC (THEME-AWARE)
    // ------------------------------------------
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    let shadowTex = null;

    function updateShadowTexture() {
      sCtx.clearRect(0, 0, 256, 256);
      const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 116);
      const { r, g, b } = themeState.rgb;
      if (!themeState.isDark) {
        sGrad.addColorStop(0, 'rgba(110, 115, 145, 0.28)');
        sGrad.addColorStop(0.5, 'rgba(135, 140, 170, 0.12)');
        sGrad.addColorStop(1, 'rgba(135, 140, 170, 0)');
      } else {
        sGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.50)`);
        sGrad.addColorStop(0.48, `rgba(${r}, ${g}, ${b}, 0.18)`);
        sGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      }
      sCtx.fillStyle = sGrad;
      sCtx.fillRect(0, 0, 256, 256);
      if (shadowTex) shadowTex.needsUpdate = true;
    }

    updateShadowTexture();
    shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.15),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.position.set(0, -2.35, -0.5);
    scene.add(shadowPlane);

    // ------------------------------------------
    // 5. 3D ORBII ROBOT HEAD
    // ------------------------------------------
    const robotRoot = new THREE.Group();
    scene.add(robotRoot);

    const robotHeadGroup = new THREE.Group();
    robotRoot.add(robotHeadGroup);

    const headGeo = new THREE.SphereGeometry(1.95, 64, 64);
    headGeo.scale(1.13, 0.96, 1.02);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xf7f7fa,
      roughness: 0.42,
      metalness: 0.04
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    robotHeadGroup.add(headMesh);

    function createCurvedRoundedRectGeometry(width, height, radius, zOffset, sphereRx, sphereRy, sphereRz) {
      const hw = width / 2;
      const hh = height / 2;
      const r = Math.min(radius, hw, hh);
      const planeGeo = new THREE.PlaneGeometry(width, height, 64, 48);
      const pos = planeGeo.attributes.position;
      const uvs = planeGeo.attributes.uv;

      for (let i = 0; i < pos.count; i++) {
        let px = pos.getX(i);
        let py = pos.getY(i);

        const ix = Math.max(0, Math.abs(px) - (hw - r));
        const iy = Math.max(0, Math.abs(py) - (hh - r));
        const cornerDist = Math.hypot(ix, iy);
        if (cornerDist > r) {
          const scale = r / cornerDist;
          px = Math.sign(px) * ((hw - r) + ix * scale);
          py = Math.sign(py) * ((hh - r) + iy * scale);
        }

        const nx = px / sphereRx;
        const ny = py / sphereRy;
        const inside = Math.max(0.05, 1.0 - nx * nx - ny * ny);
        const pz = sphereRz * Math.sqrt(inside) + zOffset;

        pos.setXYZ(i, px, py, pz);
        uvs.setXY(i, (px + hw) / width, (py + hh) / height);
      }

      planeGeo.computeVertexNormals();
      return planeGeo;
    }

    const rimGeo = createCurvedRoundedRectGeometry(3.32, 2.02, 0.86, 0.045, 1.95 * 1.13, 1.95 * 0.96, 1.95 * 1.02);
    const rimShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor1: { value: animState.rimColor1.clone() },
        uColor2: { value: animState.rimColor2.clone() }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor1;
        uniform vec3 uColor2;
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          float t = clamp(vUv.x * 0.85 + (1.0 - vUv.y) * 0.25, 0.0, 1.0);
          vec3 baseCol = mix(uColor1, uColor2, t);
          float light = dot(vNormal, normalize(vec3(0.2, 0.5, 1.0))) * 0.15 + 0.92;
          gl_FragColor = vec4(baseCol * light, 1.0);
        }
      `
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimShaderMat);
    robotHeadGroup.add(rimMesh);

    const visorCanvas = document.createElement('canvas');
    visorCanvas.width = 1024;
    visorCanvas.height = 640;
    const vCtx = visorCanvas.getContext('2d');

    const visorTexture = new THREE.CanvasTexture(visorCanvas);
    visorTexture.anisotropy = 4;

    const visorGeo = createCurvedRoundedRectGeometry(3.02, 1.72, 0.74, 0.085, 1.95 * 1.13, 1.95 * 0.96, 1.95 * 1.02);
    const visorMat = new THREE.MeshBasicMaterial({ map: visorTexture });
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    robotHeadGroup.add(visorMesh);

    function updateVisorCanvas() {
      const w = visorCanvas.width;
      const h = visorCanvas.height;
      vCtx.clearRect(0, 0, w, h);

      const bgGrad = vCtx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#14141b');
      bgGrad.addColorStop(0.35, '#09090d');
      bgGrad.addColorStop(1, '#050508');
      vCtx.fillStyle = bgGrad;
      vCtx.fillRect(0, 0, w, h);

      const glossGrad = vCtx.createRadialGradient(w * 0.22, h * 0.12, 10, w * 0.25, h * 0.18, w * 0.55);
      glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
      glossGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
      glossGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      vCtx.fillStyle = glossGrad;
      vCtx.fillRect(0, 0, w, h);

      const shiftX = animState.eyeShiftX * 72;
      const shiftY = animState.eyeShiftY * 45;
      const eyeW = 144;
      const eyeH = 228 * (1 - animState.blinkAmount * 0.92);
      const eyeRadius = Math.min(eyeW / 2, eyeH / 2);

      const leftEyeX = w * 0.345 + shiftX;
      const rightEyeX = w * 0.655 + shiftX;
      const eyeCenterY = h * 0.49 - shiftY;

      function drawEye(cx, cy, isLeft) {
        vCtx.save();
        vCtx.beginPath();
        vCtx.roundRect(cx - eyeW / 2, cy - eyeH / 2, eyeW, eyeH, eyeRadius);
        vCtx.fillStyle = '#ffffff';
        vCtx.shadowColor = 'rgba(255, 255, 255, 0.35)';
        vCtx.shadowBlur = 14;
        vCtx.fill();

        if (animState.angryAmount > 0.01) {
          const a = animState.angryAmount;
          vCtx.globalCompositeOperation = 'source-atop';
          vCtx.fillStyle = '#08080c';
          vCtx.beginPath();
          const topY = cy - eyeH / 2 - 20;
          const innerDrop = topY + a * 125;
          const outerDrop = topY - a * 15;
          if (isLeft) {
            vCtx.moveTo(cx - eyeW, topY);
            vCtx.lineTo(cx + eyeW, topY);
            vCtx.lineTo(cx + eyeW, innerDrop);
            vCtx.lineTo(cx - eyeW, outerDrop);
          } else {
            vCtx.moveTo(cx - eyeW, topY);
            vCtx.lineTo(cx + eyeW, topY);
            vCtx.lineTo(cx + eyeW, outerDrop);
            vCtx.lineTo(cx - eyeW, innerDrop);
          }
          vCtx.closePath();
          vCtx.fill();
        }
        vCtx.restore();
      }

      drawEye(leftEyeX, eyeCenterY, true);
      drawEye(rightEyeX, eyeCenterY, false);

      if (animState.targetReticle > 0.01) {
        const rx = (leftEyeX + rightEyeX) * 0.5;
        const ry = eyeCenterY + 26;
        vCtx.save();
        vCtx.globalAlpha = animState.targetReticle;
        vCtx.strokeStyle = '#ff5a1f';
        vCtx.lineWidth = 4.5;
        vCtx.beginPath();
        vCtx.arc(rx, ry, 34, 0, Math.PI * 2);
        vCtx.stroke();

        vCtx.fillStyle = '#ff5a1f';
        vCtx.beginPath();
        vCtx.arc(rx, ry, 7, 0, Math.PI * 2);
        vCtx.fill();
        vCtx.restore();
      }

      visorTexture.needsUpdate = true;
    }

    // ------------------------------------------
    // 6. 2D HEXAGONAL GRID BACKGROUND (THEME-SYNCED)
    // ------------------------------------------
    const hCtx = hexCanvas ? hexCanvas.getContext('2d') : null;
    let hW = 0;
    let hH = 0;
    let bloomX = 0.5;
    let bloomY = 0.52;

    function resizeHexCanvas() {
      if (!hexCanvas) return;
      hW = hexCanvas.width = window.innerWidth;
      hH = hexCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeHexCanvas);
    resizeHexCanvas();

    function hexFlatPath(ctx, cx, cy, r) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    function drawHexGrid(elapsedSec) {
      if (!hCtx) return;
      hCtx.clearRect(0, 0, hW, hH);

      const HEX_R = 28;
      const GAP = 2.6;
      const colW = HEX_R * 1.5;
      const rowH = HEX_R * Math.sqrt(3);
      const cols = Math.ceil(hW / colW) + 2;
      const rows = Math.ceil(hH / rowH) + 2;
      const r = HEX_R - GAP * 0.5;

      bloomX += (cursorState.x - bloomX) * 0.06;
      bloomY += (cursorState.y * 0.98 - bloomY) * 0.06;
      const gcx = hW * bloomX;
      const gcy = hH * bloomY;
      const pulse = 0.88 + 0.12 * Math.sin(elapsedSec * 2.1);

      const coreR = cursorState.isAngry ? 255 : themeState.rgb.r;
      const coreG = cursorState.isAngry ? 65 : themeState.rgb.g;
      const coreB = cursorState.isAngry ? 20 : themeState.rgb.b;

      const midR = cursorState.isAngry ? 255 : themeState.lightRgb.r;
      const midG = cursorState.isAngry ? 120 : themeState.lightRgb.g;
      const midB = cursorState.isAngry ? 50 : themeState.lightRgb.b;

      if (themeState.isDark) {
        hCtx.fillStyle = '#09090f';
        hCtx.fillRect(0, 0, hW, hH);

        for (let col = -1; col < cols; col++) {
          for (let row = -1; row < rows; row++) {
            const cx = col * colW + HEX_R;
            const cy = row * rowH + (col % 2 === 0 ? 0 : rowH / 2) + rowH / 2;

            const dx = (cx - gcx) / (hW * 0.52);
            const dy = (cy - gcy) / (hH * 0.48);
            const dist = Math.sqrt(dx * dx + dy * dy);

            const coreF = Math.max(0, 1.0 - dist / 0.34) * pulse;
            const midF = Math.max(0, 1.0 - dist / 0.70) * (1.0 - coreF * 0.55);
            const outerF = Math.max(0, 1.0 - dist / 1.05) * 0.38;

            const sr = Math.round(35 + coreF * coreR + midF * midR * 0.55 + outerF * coreR * 0.25);
            const sg = Math.round(35 + coreF * coreG + midF * midG * 0.55 + outerF * coreG * 0.25);
            const sb = Math.round(52 + coreF * coreB + midF * midB * 0.55 + outerF * coreB * 0.25);
            const sa = Math.min(1.0, 0.08 + coreF * 0.72 + midF * 0.44 + outerF * 0.26);

            const fillA = Math.max(0, (1.0 - dist / 0.28) * 0.08 * pulse);
            if (fillA > 0.004) {
              hexFlatPath(hCtx, cx, cy, r - 0.5);
              hCtx.fillStyle = `rgba(${coreR},${coreG},${coreB},${fillA.toFixed(3)})`;
              hCtx.fill();
            }

            hexFlatPath(hCtx, cx, cy, r);
            hCtx.strokeStyle = `rgba(${Math.min(255, sr)},${Math.min(255, sg)},${Math.min(255, sb)},${sa.toFixed(3)})`;
            hCtx.lineWidth = 1.35;
            hCtx.stroke();
          }
        }
      } else {
        hCtx.fillStyle = '#ffffff';
        hCtx.fillRect(0, 0, hW, hH);

        for (let col = -1; col < cols; col++) {
          for (let row = -1; row < rows; row++) {
            const cx = col * colW + HEX_R;
            const cy = row * rowH + (col % 2 === 0 ? 0 : rowH / 2) + rowH / 2;

            const dx = (cx - gcx) / (hW * 0.36);
            const dy = (cy - gcy) / (hH * 0.34);
            const dist = Math.sqrt(dx * dx + dy * dy);

            const coreF = Math.max(0, 1.0 - dist / 0.36) * pulse;
            const midF = Math.max(0, 1.0 - dist / 0.72) * (1.0 - coreF * 0.55);

            const sr = Math.round(226 - coreF * (226 - coreR) - midF * (226 - midR));
            const sg = Math.round(232 - coreF * (232 - coreG) - midF * (232 - midG));
            const sb = Math.round(242 - coreF * (242 - coreB) - midF * (242 - midB));
            const sa = Math.min(1.0, 0.55 + coreF * 0.45 + midF * 0.25);
            const strokeWidth = 1.15 + coreF * 0.85;

            const fillA = Math.max(0, (1.0 - dist / 0.30) * 0.09 * pulse);
            if (fillA > 0.004) {
              hexFlatPath(hCtx, cx, cy, r - 0.5);
              hCtx.fillStyle = `rgba(${coreR},${coreG},${coreB},${fillA.toFixed(3)})`;
              hCtx.fill();
            }

            hexFlatPath(hCtx, cx, cy, r);
            hCtx.strokeStyle = `rgba(${Math.max(0, sr)},${Math.max(0, sg)},${Math.max(0, sb)},${sa.toFixed(3)})`;
            hCtx.lineWidth = strokeWidth;
            hCtx.stroke();
          }
        }
      }
    }

    // ------------------------------------------
    // 7. POINTER, TOUCH & CUSTOM CURSOR INTERACTIONS
    // ------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    function updateTrackingPosition(clientX, clientY) {
      cursorState.rawPxX = clientX;
      cursorState.rawPxY = clientY;
      cursorState.targetX = clientX / window.innerWidth;
      cursorState.targetY = clientY / window.innerHeight;
      if (customCursor) {
        customCursor.style.transform = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`;
      }
    }

    function syncCursorClasses() {
      if (!customCursor) return;
      customCursor.classList.toggle('cursor-angry-poke', cursorState.isAngry);
      customCursor.classList.toggle('cursor-cta-hover', !cursorState.isAngry && cursorState.isHoveringInteractive);
    }

    window.addEventListener('pointermove', (e) => {
      updateTrackingPosition(e.clientX, e.clientY);
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      updateTrackingPosition(e.clientX, e.clientY);
    }, { passive: true });

    window.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length > 0) {
        updateTrackingPosition(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches && e.touches.length > 0) {
        updateTrackingPosition(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    let touchIdleTimer = null;
    window.addEventListener('touchend', () => {
      clearTimeout(touchIdleTimer);
      touchIdleTimer = setTimeout(() => {
        cursorState.targetX = 0.5;
        cursorState.targetY = 0.45;
      }, 1800);
    }, { passive: true });

    // Hovering buttons/links expands custom cursor & triggers friendly nod
    document.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('pointerenter', () => {
        cursorState.isHoveringInteractive = true;
        syncCursorClasses();
        triggerNod();
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        cursorState.isHoveringInteractive = false;
        syncCursorClasses();
      }, { passive: true });
    });

    renderer.domElement.addEventListener('pointerdown', (e) => {
      updateTrackingPosition(e.clientX, e.clientY);

      pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects([visorMesh, rimMesh, headMesh]);
      if (hits.length > 0) {
        if (hits[0].object === visorMesh) {
          cursorState.isAngry = !cursorState.isAngry;
          syncCursorClasses();
          if (angryTimeout) clearTimeout(angryTimeout);
          if (cursorState.isAngry) {
            angryTimeout = setTimeout(() => {
              cursorState.isAngry = false;
              syncCursorClasses();
            }, 3500);
          }
        } else {
          cursorState.isAngry = false;
          syncCursorClasses();
        }
      } else if (cursorState.isAngry) {
        cursorState.isAngry = false;
        syncCursorClasses();
      }
    });

    // ------------------------------------------
    // 8. LISTEN TO PORTAL THEME CHANGES
    // ------------------------------------------
    function syncThreeThemeLights() {
      ambientLight.intensity = themeState.isDark ? 0.78 : 0.90;
      keyLight.intensity = themeState.isDark ? 0.82 : 0.60;
      rimLight.intensity = themeState.isDark ? 0.48 : 0.08;
      rimLight.color.set(themeState.primaryHex);
      fillLight.color.set(themeState.lightHex);
      updateShadowTexture();
    }

    window.addEventListener('portal:theme-color-changed', (e) => {
      refreshThemeState(e.detail);
      syncThreeThemeLights();
    });

    window.addEventListener('portal:theme-mode-changed', () => {
      refreshThemeState();
      syncThreeThemeLights();
    });

    // ------------------------------------------
    // 9. RESIZE & ANIMATION LOOP
    // ------------------------------------------
    function onWindowResize() {
      const aspect = window.innerWidth / window.innerHeight;
      camera.aspect = aspect;
      const isMobileScreen = window.innerWidth < 768;
      if (isMobileScreen) {
        camera.position.z = 14.2 + Math.max(0, (0.85 - aspect) * 4.5);
      } else {
        camera.position.z = 13.5;
      }
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener('resize', onWindowResize);
    onWindowResize();

    const startTime = performance.now();
    let nextBlinkTime = 2.8;

    function animate(now) {
      requestAnimationFrame(animate);
      const elapsedSec = (now - startTime) / 1000;

      cursorState.x += (cursorState.targetX - cursorState.x) * 0.18;
      cursorState.y += (cursorState.targetY - cursorState.y) * 0.18;

      const dx = cursorState.x - 0.5;
      const dy = cursorState.y - 0.5;

      const targetRotY = THREE.MathUtils.clamp(dx * 1.32, -0.72, 0.72);
      const targetRotX = THREE.MathUtils.clamp(dy * 0.95, -0.52, 0.52);
      const targetRotZ = THREE.MathUtils.clamp(-dx * dy * 0.52, -0.22, 0.22);

      animState.headRotY += (targetRotY - animState.headRotY) * 0.14;
      animState.headRotX += (targetRotX - animState.headRotX) * 0.14;
      animState.headRotZ += (targetRotZ - animState.headRotZ) * 0.14;

      let nodRotX = 0;
      let nodPosY = 0;
      let nodBlink = 0;

      if (isNodding) {
        const nodElapsed = (now - nodStartTime) / 1000;
        const nodDuration = 0.88;
        if (nodElapsed < nodDuration) {
          const p = nodElapsed / nodDuration;
          const env = Math.sin(p * Math.PI) * Math.pow(1 - p, 0.35);
          const wave = Math.sin(nodElapsed * Math.PI * 4.6);
          const downwardBias = Math.sin(p * Math.PI) * 0.22;
          nodRotX = (wave * 0.22 + downwardBias) * env * 1.6;
          nodPosY = -Math.max(0, nodRotX) * 0.18;
          if (p > 0.12 && p < 0.45) {
            nodBlink = Math.sin(((p - 0.12) / 0.33) * Math.PI) * 0.38;
          }
        } else {
          isNodding = false;
        }
      }

      robotHeadGroup.rotation.y = animState.headRotY;
      robotHeadGroup.rotation.x = animState.headRotX + nodRotX;
      robotHeadGroup.rotation.z = animState.headRotZ;

      const isMobileScreen = window.innerWidth < 768;
      const targetScale = isMobileScreen
        ? Math.max(0.64, Math.min(0.76, window.innerWidth / 520))
        : 0.95;
      robotRoot.scale.set(targetScale, targetScale, targetScale);
      robotRoot.position.x += (dx * 0.38 - robotRoot.position.x) * 0.12;

      const targetEyeX = THREE.MathUtils.clamp(dx * 1.55, -0.72, 0.72);
      const targetEyeY = THREE.MathUtils.clamp(-dy * 1.45, -0.65, 0.65);
      animState.eyeShiftX += (targetEyeX - animState.eyeShiftX) * 0.2;
      animState.eyeShiftY += (targetEyeY - animState.eyeShiftY) * 0.2;

      const floatY = Math.sin(elapsedSec * 2.1) * 0.09;
      const baseOffsetY = isMobileScreen ? 0.12 : 0.18;
      robotRoot.position.y = baseOffsetY + floatY + nodPosY;

      const currentScale = robotRoot.scale.x;
      const shadowScale = THREE.MathUtils.clamp(1.0 - floatY * 0.15, 0.5, 1.3);
      shadowPlane.position.y = -2.35 * currentScale + baseOffsetY;
      shadowPlane.scale.set(shadowScale * currentScale, shadowScale * currentScale, 1);

      const bloomEl = document.getElementById('hex-center-bloom');
      if (bloomEl) {
        bloomEl.style.transform = `translate3d(${(cursorState.x - 0.5) * 22}px, ${(cursorState.y - 0.5) * 15}px, 0)`;
      }

      const targetC1 = cursorState.isAngry
        ? new THREE.Color('#ff3b0f')
        : new THREE.Color(themeState.lightHex);
      const targetC2 = cursorState.isAngry
        ? new THREE.Color('#ff8533')
        : new THREE.Color(themeState.primaryHex);

      animState.rimColor1.lerp(targetC1, 0.1);
      animState.rimColor2.lerp(targetC2, 0.1);
      rimShaderMat.uniforms.uColor1.value.copy(animState.rimColor1);
      rimShaderMat.uniforms.uColor2.value.copy(animState.rimColor2);

      const targetAngry = cursorState.isAngry ? 1.0 : 0.0;
      animState.angryAmount += (targetAngry - animState.angryAmount) * 0.18;
      animState.targetReticle += (targetAngry - animState.targetReticle) * 0.2;

      if (nodBlink > 0) {
        animState.blinkAmount = Math.max(animState.blinkAmount, nodBlink);
      }

      if (elapsedSec > nextBlinkTime && animState.angryAmount < 0.1) {
        const blinkPhase = (elapsedSec - nextBlinkTime) / 0.18;
        if (blinkPhase <= 1.0) {
          animState.blinkAmount = Math.sin(blinkPhase * Math.PI);
        } else {
          animState.blinkAmount = 0;
          nextBlinkTime = elapsedSec + 3.2 + Math.random() * 2.5;
        }
      } else {
        animState.blinkAmount *= 0.8;
      }

      drawHexGrid(elapsedSec);
      updateVisorCanvas();
      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOrbiiDashboard);
  } else {
    initOrbiiDashboard();
  }
})();

