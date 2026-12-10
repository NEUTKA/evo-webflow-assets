(() => {
  'use strict';

  const GLOBAL_KEY = 'EvoHomeSnow';
  if (window[GLOBAL_KEY]) return;

  const launchScript = document.querySelector('script[data-evo-launch="home"]');
  const snowSetting = (launchScript?.getAttribute('data-evo-snow') || 'on').toLowerCase();
  if (snowSetting === 'off' || snowSetting === 'false' || snowSetting === '0') return;

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const STORAGE_KEY = 'evo_home_snow_enabled';
  const BASE_ACCUMULATION_MS = 5 * 60 * 1000; // 5 minutes to full plush drift

  let speedMultiplier = 1;
  try {
    const urlSpeed = Number(new URLSearchParams(window.location.search).get('snow_speed'));
    if (Number.isFinite(urlSpeed) && urlSpeed > 0 && urlSpeed <= 60) {
      speedMultiplier = urlSpeed;
    }
  } catch (_) {}

  let enabled = !prefersReducedMotion;
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved === '0') enabled = false;
    if (saved === '1') enabled = true;
  } catch (_) {}

  /* ===== Styles ===== */
  const style = document.createElement('style');
  style.id = 'evo-home-snow-style';
  style.textContent = `
    #evo-snow-canvas {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 9998;
      transition: opacity .35s ease;
    }
    html[data-evo-snow-paused="1"] #evo-snow-canvas,
    html[data-evo-snow-paused="1"] .evo-snow-cap-canvas,
    html[data-evo-snow-paused="1"] .evo-footer-snow-canvas,
    html[data-evo-snow-paused="1"] #evo-bottom-frost {
      opacity: 0 !important;
    }

    .evo-snow-btn-host {
      position: relative !important;
      overflow: visible !important;
    }
    /* Exact button width (no overhanging shelf past rounded corners!) */
    .evo-snow-cap-canvas {
      position: absolute;
      left: 0;
      top: -12px;
      width: 100%;
      height: 30px;
      pointer-events: none;
      z-index: 6;
      transition: opacity .25s ease;
    }

    .evo-footer-snow-host {
      position: relative !important;
      overflow: visible !important;
    }
    .evo-footer-snow-canvas {
      position: absolute;
      left: 0;
      top: -22px;
      width: 100%;
      height: 30px;
      pointer-events: none;
      z-index: 6;
      transition: opacity .35s ease;
    }

    #evo-bottom-frost {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      height: 18px;
      pointer-events: none;
      z-index: 9997;
      background: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(219,234,254,0.38) 65%, rgba(255,255,255,0.72) 100%);
      transition: opacity .35s ease;
    }

    #evo-snow-toggle {
      position: fixed;
      right: 14px;
      bottom: 14px;
      z-index: 9999;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 999px;
      border: 1px solid rgba(147, 197, 253, 0.7);
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(8px);
      color: #1e3a8a;
      font: 700 12px/1 system-ui, -apple-system, sans-serif;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.14);
      transition: transform .15s ease, background .15s ease;
    }
    #evo-snow-toggle:hover {
      background: #ffffff;
      transform: translateY(-1px);
    }
    @media (max-width: 640px) {
      .evo-footer-snow-canvas { height: 22px; top: -16px; }
      #evo-snow-toggle { right: 10px; bottom: 10px; padding: 6px 9px; font-size: 11px; }
    }
  `;
  document.head.appendChild(style);

  /* ===== Main Snowfall Canvas ===== */
  const canvas = document.createElement('canvas');
  canvas.id = 'evo-snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const bottomFrost = document.createElement('div');
  bottomFrost.id = 'evo-bottom-frost';
  bottomFrost.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bottomFrost);

  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'evo-snow-toggle';
  toggleBtn.type = 'button';
  toggleBtn.setAttribute('aria-label', 'Toggle winter snow effect');
  document.body.appendChild(toggleBtn);

  const ctx = canvas.getContext('2d');
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const buttonEntries = new Map();
  const footerEntries = new Map();

  function resizeViewport() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buttonEntries.forEach((e) => { e.needsResize = true; });
    footerEntries.forEach((e) => { e.needsResize = true; });
  }
  resizeViewport();
  window.addEventListener('resize', resizeViewport, { passive: true });

  /* ===== Soft Pre-rendered Snowflake Sprite (no hard bubble rings!) ===== */
  const spriteSize = 24;
  const sprite = document.createElement('canvas');
  sprite.width = spriteSize;
  sprite.height = spriteSize;
  const sctx = sprite.getContext('2d');
  const sg = sctx.createRadialGradient(12, 12, 1, 12, 12, 11);
  sg.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sg.addColorStop(0.42, 'rgba(245, 250, 255, 0.92)');
  sg.addColorStop(0.72, 'rgba(186, 214, 252, 0.42)');
  sg.addColorStop(1, 'rgba(186, 214, 252, 0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, spriteSize, spriteSize);

  /* ===== Snowflakes & Click-Shed Particles ===== */
  const flakeCount = vw < 640 ? 64 : 118;
  const flakes = [];
  const shedParticles = [];

  function makeFlake(randomY) {
    const depth = 0.25 + Math.random() * 0.75;
    return {
      x: Math.random() * vw,
      y: randomY ? Math.random() * vh : -10 - Math.random() * 44,
      r: 2.0 + depth * 3.4,
      vy: 0.58 + depth * 1.05,
      vx: (Math.random() - 0.5) * 0.35,
      swayAmp: 0.22 + Math.random() * 0.65,
      swayFreq: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.55 + depth * 0.42
    };
  }
  for (let i = 0; i < flakeCount; i++) flakes.push(makeFlake(true));

  function spawnClickShed(rect, entry) {
    const n = entry.cols;
    const stepX = rect.width / Math.max(1, n - 1);
    let spawned = 0;
    for (let i = 0; i < n; i++) {
      const h = entry.heights[i];
      if (h < 0.35) continue;
      const clumps = h > 5 ? 2 : 1;
      for (let c = 0; c < clumps; c++) {
        spawned++;
        shedParticles.push({
          x: rect.left + i * stepX + (Math.random() - 0.5) * 5,
          y: rect.top + (entry.surfaceOffsets ? entry.surfaceOffsets[i] : 0) - Math.random() * Math.min(8, h),
          vx: (Math.random() - 0.5) * 2.9,
          vy: -0.8 - Math.random() * 1.9,
          gravity: 0.11 + Math.random() * 0.05,
          r: 2.2 + Math.random() * (2.0 + h * 0.18),
          alpha: 0.95,
          decay: 0.015 + Math.random() * 0.012
        });
      }
    }
    const minBurst = Math.max(0, 16 - spawned);
    for (let k = 0; k < minBurst; k++) {
      shedParticles.push({
        x: rect.left + 10 + Math.random() * Math.max(10, rect.width - 20),
        y: rect.top + 1,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -0.6 - Math.random() * 1.6,
        gravity: 0.1 + Math.random() * 0.05,
        r: 2.0 + Math.random() * 2.6,
        alpha: 0.92,
        decay: 0.017 + Math.random() * 0.012
      });
    }
  }

  /* ===== Exact Rounded-Corner Geometry & Fluffy Contour ===== */
  function readCornerRadii(el, w, h) {
    try {
      const cs = window.getComputedStyle(el);
      const maxR = Math.min(w * 0.45, h * 0.5, 22);
      const rL = Math.min(maxR, Math.max(0, parseFloat(cs.borderTopLeftRadius) || 0));
      const rR = Math.min(maxR, Math.max(0, parseFloat(cs.borderTopRightRadius) || 0));
      return { rL, rR };
    } catch (_) {
      return { rL: 12, rR: 12 };
    }
  }

  function computeButtonSurface(entry, cssW, btnH) {
    const { rL, rR } = entry.isFooter
      ? { rL: 0, rR: 0 }
      : readCornerRadii(entry.el, cssW, btnH);

    const cols = entry.cols;
    const surf = new Float32Array(cols);
    const slopeWeight = new Float32Array(cols);

    for (let i = 0; i < cols; i++) {
      const t = i / (cols - 1);
      const x = t * cssW;
      let yOff = 0;
      let slopeW = 1;

      if (rL > 1 && x < rL) {
        const dx = rL - x;
        const rad = Math.sqrt(Math.max(0, rL * rL - dx * dx));
        yOff = rL - rad;
        // cos(theta) = rad / rL -> snow slides off steeper vertical edges, hugs top curve naturally
        const cosT = rad / rL;
        slopeW = Math.pow(Math.max(0, (cosT - 0.22) / 0.78), 1.35);
      } else if (rR > 1 && x > cssW - rR) {
        const dx = x - (cssW - rR);
        const rad = Math.sqrt(Math.max(0, rR * rR - dx * dx));
        yOff = rR - rad;
        const cosT = rad / rR;
        slopeW = Math.pow(Math.max(0, (cosT - 0.22) / 0.78), 1.35);
      } else if (entry.isFooter) {
        slopeW = Math.pow(Math.sin(t * Math.PI), 0.22);
      }

      // Organic multi-lobe fluffy snow waves so snow forms soft natural pillows instead of a flat line
      const pillowWave =
        0.72 +
        0.18 * Math.sin(t * Math.PI * 2.6 + entry.seed) +
        0.12 * Math.cos(t * Math.PI * 5.2 + entry.seed * 1.9);

      surf[i] = yOff;
      slopeWeight[i] = Math.max(0, slopeW * pillowWave);
    }

    entry.surfaceOffsets = surf;
    entry.contour = slopeWeight;
  }

  function depositSnow(entry, normX, amount) {
    if (!entry.contour) return;
    const idx = Math.round(normX * (entry.cols - 1));
    if (idx < 0 || idx >= entry.cols) return;
    const h = entry.heights;
    const spread = [
      [0, 1.0],
      [-1, 0.68], [1, 0.68],
      [-2, 0.34], [2, 0.34],
      [-3, 0.14], [3, 0.14]
    ];
    for (let s = 0; s < spread.length; s++) {
      const k = idx + spread[s][0];
      if (k < 0 || k >= entry.cols) continue;
      const cap = entry.maxH * entry.contour[k];
      if (cap <= 0.1) continue;
      h[k] = Math.min(cap, h[k] + amount * spread[s][1]);
    }
    entry.dirty = true;
  }

  function relaxPowder(entry) {
    const h = entry.heights;
    const c = entry.contour;
    if (!c) return;
    const n = entry.cols;
    for (let i = 1; i < n - 1; i++) {
      const cap = entry.maxH * c[i];
      if (cap <= 0.08) {
        h[i] = 0;
        continue;
      }
      const avg = (h[i - 1] + h[i] * 2 + h[i + 1]) * 0.25;
      h[i] = Math.min(cap, h[i] * 0.84 + avg * 0.16);
    }
    h[0] = Math.min(entry.maxH * c[0], h[0]);
    h[n - 1] = Math.min(entry.maxH * c[n - 1], h[n - 1]);
  }

  function drawSnowDrift(entry) {
    const el = entry.el;
    const c = entry.canvas;
    const cssW = Math.max(20, Math.round(c.clientWidth));
    const cssH = Math.max(20, Math.round(c.clientHeight));
    const btnH = Math.max(24, Math.round(el.clientHeight));

    if (entry.needsResize || !entry.surfaceOffsets || c.width !== Math.floor(cssW * dpr) || c.height !== Math.floor(cssH * dpr)) {
      c.width = Math.floor(cssW * dpr);
      c.height = Math.floor(cssH * dpr);
      computeButtonSurface(entry, cssW, btnH);
      entry.needsResize = false;
    }

    const g = entry.ctx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);

    const n = entry.cols;
    const h = entry.heights;
    const surf = entry.surfaceOffsets;

    // Find active span where snow actually sits (so corners stay 100% clean and curve-hugging!)
    let first = -1;
    let last = -1;
    for (let i = 0; i < n; i++) {
      if (h[i] > 0.2) {
        if (first === -1) first = i;
        last = i;
      }
    }
    if (first === -1 || last - first < 2) {
      entry.dirty = false;
      return;
    }

    const baseY = entry.baseY; // Y coordinate in canvas corresponding to button's exact top border (y=0)
    const stepX = cssW / (n - 1);

    // Build smooth closed snow pillow hugging the exact curved surfaceY(x)
    g.save();
    g.beginPath();

    // Start smoothly tucked onto the left curved surface
    const startX = first * stepX;
    const startBaseY = baseY + surf[first];
    g.moveTo(startX, startBaseY + 0.5);

    // Top fluffy organic snow crest (left -> right)
    for (let i = first; i <= last; i++) {
      const x = i * stepX;
      const y = baseY + surf[i] - h[i];
      if (i === first) {
        g.lineTo(x, y);
      } else {
        const px = (i - 1) * stepX;
        const py = baseY + surf[i - 1] - h[i - 1];
        g.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
      }
    }
    const endX = last * stepX;
    const endBaseY = baseY + surf[last];
    g.lineTo(endX, endBaseY + 0.5);

    // Bottom edge hugging the button's exact curve + soft organic melt drape (right -> left)
    for (let i = last; i >= first; i--) {
      const x = i * stepX;
      const thicknessRatio = Math.min(1, h[i] / entry.maxH);
      // Soft pillowy bottom lip overlapping just 1.5–4.5px onto the top face of the button
      const drapeWave = 0.65 + 0.35 * Math.sin(i * 0.9 + entry.seed * 1.4);
      const drape = thicknessRatio > 0.08 ? thicknessRatio * entry.maxDrape * drapeWave : 0;
      const y = baseY + surf[i] + drape;
      if (i === last) {
        g.lineTo(x, y);
      } else {
        const nx = (i + 1) * stepX;
        const nr = Math.min(1, h[i + 1] / entry.maxH);
        const nd = nr > 0.08 ? nr * entry.maxDrape * (0.65 + 0.35 * Math.sin((i + 1) * 0.9 + entry.seed * 1.4)) : 0;
        const ny = baseY + surf[i + 1] + nd;
        g.quadraticCurveTo(nx, ny, (nx + x) * 0.5, (ny + y) * 0.5);
      }
    }
    g.closePath();

    // Soft 3D snow shading (bright pure white top -> gentle cool underside shading, NO hard blue outline!)
    const grad = g.createLinearGradient(0, baseY - entry.maxH, 0, baseY + entry.maxDrape + 6);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.58, '#f7faff');
    grad.addColorStop(0.88, '#e6f0fe');
    grad.addColorStop(1, '#d7e6fc');

    g.shadowColor = 'rgba(15, 28, 63, 0.22)';
    g.shadowBlur = 4;
    g.shadowOffsetX = 0;
    g.shadowOffsetY = 1.6;
    g.fillStyle = grad;
    g.fill();

    // Very soft subtle contour shadow on bottom only so white buttons still clearly show snow without hard lines
    g.shadowColor = 'transparent';
    g.lineWidth = 0.6;
    g.strokeStyle = 'rgba(148, 179, 224, 0.38)';
    g.stroke();

    g.restore();
    entry.dirty = false;
  }

  function attachButton(el) {
    if (!el || buttonEntries.has(el)) return;
    if (el.id === 'evo-snow-toggle') return;
    if (el.closest('dialog')) return;

    el.classList.add('evo-snow-btn-host');
    const c = document.createElement('canvas');
    c.className = 'evo-snow-cap-canvas';
    c.setAttribute('aria-hidden', 'true');
    el.appendChild(c);

    const cols = 40;
    const seed = Math.random() * Math.PI * 2;
    const entry = {
      el,
      canvas: c,
      ctx: c.getContext('2d'),
      cols,
      heights: new Float32Array(cols),
      contour: null,
      surfaceOffsets: null,
      isFooter: false,
      seed,
      maxH: 10.5,
      baseY: 12,
      maxDrape: 4.4,
      startedAt: performance.now(),
      dirty: true,
      needsResize: true
    };
    computeButtonSurface(entry, Math.max(40, el.clientWidth || 160), Math.max(32, el.clientHeight || 48));
    // Gentle initial natural frosting (~18%) so snow already hugs the curved top softly
    for (let i = 0; i < cols; i++) {
      entry.heights[i] = entry.maxH * entry.contour[i] * 0.18;
    }
    buttonEntries.set(el, entry);

    const shed = () => {
      if (!enabled) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        spawnClickShed(rect, entry);
      }
      entry.heights.fill(0);
      entry.startedAt = performance.now();
      entry.dirty = true;
      drawSnowDrift(entry);
    };

    el.addEventListener('pointerdown', shed, { passive: true });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') shed();
    });
  }

  function attachFooter(el) {
    if (!el || footerEntries.has(el)) return;
    if (el.querySelector(':scope > .evo-footer-snow-canvas')) return;
    el.classList.add('evo-footer-snow-host');

    const c = document.createElement('canvas');
    c.className = 'evo-footer-snow-canvas';
    c.setAttribute('aria-hidden', 'true');
    el.appendChild(c);

    const cols = 92;
    const seed = Math.random() * Math.PI * 2;
    const entry = {
      el,
      canvas: c,
      ctx: c.getContext('2d'),
      cols,
      heights: new Float32Array(cols),
      contour: null,
      surfaceOffsets: null,
      isFooter: true,
      seed,
      maxH: 19,
      baseY: 22,
      maxDrape: 5.5,
      startedAt: performance.now(),
      dirty: true,
      needsResize: true
    };
    computeButtonSurface(entry, Math.max(300, el.clientWidth || vw), Math.max(60, el.clientHeight || 120));
    for (let i = 0; i < cols; i++) {
      entry.heights[i] = entry.maxH * entry.contour[i] * 0.25;
    }
    footerEntries.set(el, entry);
  }

  function scanTargets() {
    const root = document.getElementById('evo-selling-home') || document.body;
    const btnSelectors = [
      '[data-evo-snow-btn]',
      '#evo-selling-home .esh-btn',
      '#evo-selling-home .esh-save-btn',
      '#evo-selling-home .esh-level-btn',
      '#evo-selling-home .esh-goal-btn'
    ].join(',');
    root.querySelectorAll(btnSelectors).forEach(attachButton);

    const footers = document.querySelectorAll(
      'footer, [role="contentinfo"], .footer, #footer, [data-evo-snow-footer]'
    );
    if (footers.length) {
      footers.forEach(attachFooter);
    } else if (root && root.id === 'evo-selling-home') {
      const fallback = root.querySelector('.esh-teacher-strip, .esh-final-cta');
      if (fallback) attachFooter(fallback);
    }
  }

  /* ===== Visible Target Rect Cache for Real Flake Collisions ===== */
  let visibleTargets = [];
  let lastRectRefresh = 0;

  function refreshVisibleTargets(now) {
    lastRectRefresh = now;
    const list = [];
    buttonEntries.forEach((entry, el) => {
      if (!document.body.contains(el)) {
        buttonEntries.delete(el);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width > 12 && r.height > 12 && r.bottom > -20 && r.top < vh + 20) {
        list.push({ rect: r, entry, deposit: 0.4 });
      }
    });
    footerEntries.forEach((entry, el) => {
      if (!document.body.contains(el)) {
        footerEntries.delete(el);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width > 40 && r.bottom > -20 && r.top < vh + 30) {
        list.push({ rect: r, entry, deposit: 0.55 });
      }
    });
    visibleTargets = list;
  }

  function advanceNaturalAccumulation(entry, now) {
    if (!entry.contour) return;
    const duration = BASE_ACCUMULATION_MS / speedMultiplier;
    const elapsed = Math.max(0, now - entry.startedAt);
    const linear = Math.min(1, elapsed / duration);
    const targetFloor = linear === 0 ? 0 : Math.pow(linear, 0.72);
    let changed = false;
    for (let i = 0; i < entry.cols; i++) {
      const desired = entry.maxH * entry.contour[i] * targetFloor;
      if (entry.heights[i] < desired) {
        entry.heights[i] = Math.min(desired, entry.heights[i] + 0.14 * speedMultiplier);
        changed = true;
      }
    }
    if (changed) {
      relaxPowder(entry);
      entry.dirty = true;
    }
  }

  /* ===== Main Loop ===== */
  let rafId = null;
  let lastAccumTick = 0;

  function tick(now) {
    if (!enabled || document.hidden) {
      rafId = null;
      return;
    }

    if (now - lastRectRefresh > 160) refreshVisibleTargets(now);

    ctx.clearRect(0, 0, vw, vh);

    // 1) Falling snowflakes + real landing along curved top edge of buttons & footer
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const prevY = f.y;
      f.phase += f.swayFreq;
      f.x += f.vx + Math.sin(f.phase) * f.swayAmp;
      f.y += f.vy;

      let landed = false;
      for (let t = 0; t < visibleTargets.length; t++) {
        const tgt = visibleTargets[t];
        const r = tgt.rect;
        const margin = tgt.entry.isFooter ? 2 : Math.min(10, r.width * 0.08);
        if (
          f.x >= r.left + margin &&
          f.x <= r.right - margin &&
          prevY <= r.top + 4 &&
          f.y >= r.top - 2
        ) {
          const normX = (f.x - r.left) / r.width;
          depositSnow(tgt.entry, normX, tgt.deposit * (0.6 + f.r * 0.14));
          relaxPowder(tgt.entry);
          flakes[i] = makeFlake(false);
          landed = true;
          break;
        }
      }
      if (landed) continue;

      if (f.y > vh + 12) {
        flakes[i] = makeFlake(false);
        continue;
      }
      if (f.x < -14) f.x = vw + 12;
      if (f.x > vw + 14) f.x = -12;

      const d = f.r * 2.2;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(sprite, f.x - d * 0.5, f.y - d * 0.5, d, d);
    }

    // 2) Shed snow clumps on button click
    for (let i = shedParticles.length - 1; i >= 0; i--) {
      const p = shedParticles[i];
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha <= 0 || p.y > vh + 24) {
        shedParticles.splice(i, 1);
        continue;
      }
      const d = p.r * 2.2;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.drawImage(sprite, p.x - d * 0.5, p.y - d * 0.5, d, d);
    }
    ctx.globalAlpha = 1;

    // 3) Smooth 5-min accumulation & redraw
    if (now - lastAccumTick > 140) {
      lastAccumTick = now;
      buttonEntries.forEach((entry) => {
        advanceNaturalAccumulation(entry, now);
        if (entry.dirty) drawSnowDrift(entry);
      });
      footerEntries.forEach((entry) => {
        advanceNaturalAccumulation(entry, now);
        if (entry.dirty) drawSnowDrift(entry);
      });
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function syncState() {
    document.documentElement.setAttribute('data-evo-snow-paused', enabled ? '0' : '1');
    toggleBtn.textContent = enabled ? '❄ Snow: On' : '❄ Snow: Off';
    if (enabled && !rafId && !document.hidden) {
      refreshVisibleTargets(performance.now());
      buttonEntries.forEach((e) => { e.dirty = true; drawSnowDrift(e); });
      footerEntries.forEach((e) => { e.dirty = true; drawSnowDrift(e); });
      rafId = window.requestAnimationFrame(tick);
    }
    if (!enabled && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
      ctx.clearRect(0, 0, vw, vh);
    }
  }

  toggleBtn.addEventListener('click', () => {
    enabled = !enabled;
    try { sessionStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch (_) {}
    syncState();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && enabled && !rafId) {
      rafId = window.requestAnimationFrame(tick);
    }
  });
  window.addEventListener('scroll', () => { lastRectRefresh = 0; }, { passive: true });

  scanTargets();
  const observer = new MutationObserver(() => scanTargets());
  observer.observe(document.body, { childList: true, subtree: true });

  syncState();

  window[GLOBAL_KEY] = {
    rescan: scanTargets,
    setSpeed(mult) {
      if (Number.isFinite(mult) && mult > 0) {
        speedMultiplier = mult;
        const now = performance.now();
        buttonEntries.forEach((e) => { advanceNaturalAccumulation(e, now); drawSnowDrift(e); });
        footerEntries.forEach((e) => { advanceNaturalAccumulation(e, now); drawSnowDrift(e); });
      }
    },
    resetAll() {
      const now = performance.now();
      buttonEntries.forEach((e) => {
        e.heights.fill(0);
        e.startedAt = now;
        e.dirty = true;
        drawSnowDrift(e);
      });
      footerEntries.forEach((e) => {
        e.heights.fill(0);
        e.startedAt = now;
        e.dirty = true;
        drawSnowDrift(e);
      });
    },
    getSpeed() { return speedMultiplier; }
  };
})();
