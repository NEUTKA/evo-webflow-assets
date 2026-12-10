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
    .evo-snow-cap-canvas {
      position: absolute;
      left: -2px;
      top: -13px;
      width: calc(100% + 4px);
      height: 20px;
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
      top: -24px;
      width: 100%;
      height: 30px;
      pointer-events: none;
      z-index: 6;
      transition: opacity .35s ease;
    }

    /* Subtle winter frost along viewport bottom */
    #evo-bottom-frost {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      height: 20px;
      pointer-events: none;
      z-index: 9997;
      background: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(219,234,254,0.45) 62%, rgba(255,255,255,0.78) 100%);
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
      .evo-footer-snow-canvas { height: 22px; top: -17px; }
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

  const buttonEntries = new Map();
  const footerEntries = new Map();

  resizeViewport();
  window.addEventListener('resize', resizeViewport, { passive: true });

  /* ===== Snowflakes & Clump Shed Particles ===== */
  const flakeCount = vw < 640 ? 68 : 128;
  const flakes = [];
  const shedParticles = [];

  function makeFlake(randomY) {
    const depth = 0.25 + Math.random() * 0.75;
    return {
      x: Math.random() * vw,
      y: randomY ? Math.random() * vh : -8 - Math.random() * 48,
      r: 1.5 + depth * 2.9,
      vy: 0.6 + depth * 1.15,
      vx: (Math.random() - 0.5) * 0.38,
      swayAmp: 0.25 + Math.random() * 0.72,
      swayFreq: 0.009 + Math.random() * 0.016,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.58 + depth * 0.38
    };
  }
  for (let i = 0; i < flakeCount; i++) flakes.push(makeFlake(true));

  function spawnClickShed(rect, entry) {
    const n = entry.cols;
    const stepX = rect.width / Math.max(1, n - 1);
    let spawned = 0;
    for (let i = 0; i < n; i++) {
      const h = entry.heights[i];
      if (h < 0.4) continue;
      const clumps = h > 5 ? 2 : 1;
      for (let c = 0; c < clumps; c++) {
        spawned++;
        shedParticles.push({
          x: rect.left + i * stepX + (Math.random() - 0.5) * 6,
          y: rect.top - Math.random() * Math.min(10, h),
          vx: (Math.random() - 0.5) * 3.1,
          vy: -0.9 - Math.random() * 2.1,
          gravity: 0.11 + Math.random() * 0.06,
          r: 1.8 + Math.random() * (1.8 + h * 0.16),
          alpha: 0.96,
          decay: 0.014 + Math.random() * 0.012
        });
      }
    }
    // Always give crisp feedback burst even early in accumulation
    const minBurst = Math.max(0, 18 - spawned);
    for (let k = 0; k < minBurst; k++) {
      shedParticles.push({
        x: rect.left + 8 + Math.random() * Math.max(10, rect.width - 16),
        y: rect.top + (Math.random() - 0.5) * 3,
        vx: (Math.random() - 0.5) * 2.6,
        vy: -0.7 - Math.random() * 1.8,
        gravity: 0.1 + Math.random() * 0.05,
        r: 1.6 + Math.random() * 2.3,
        alpha: 0.94,
        decay: 0.016 + Math.random() * 0.012
      });
    }
  }

  /* ===== Organic Heightmap Snow Renderer (Buttons & Footer) ===== */
  function makeContourWeights(cols, seed) {
    const w = new Float32Array(cols);
    for (let i = 0; i < cols; i++) {
      const t = i / (cols - 1);
      // Taper gently at left/right corners like real snow resting on a rounded button
      const edgeTaper = Math.pow(Math.sin(t * Math.PI), 0.42);
      const wave =
        0.74 +
        0.16 * Math.sin(t * Math.PI * 3.2 + seed) +
        0.10 * Math.cos(t * Math.PI * 6.5 + seed * 1.7);
      w[i] = Math.max(0.18, edgeTaper * wave);
    }
    return w;
  }

  function depositSnow(entry, normX, amount) {
    const idx = Math.round(normX * (entry.cols - 1));
    if (idx < 0 || idx >= entry.cols) return;
    const h = entry.heights;
    const cap = entry.maxH * entry.contour[idx];
    // Spread onto center & neighbors for natural powder mounding
    h[idx] = Math.min(cap, h[idx] + amount);
    if (idx > 0) h[idx - 1] = Math.min(entry.maxH * entry.contour[idx - 1], h[idx - 1] + amount * 0.62);
    if (idx < entry.cols - 1) h[idx + 1] = Math.min(entry.maxH * entry.contour[idx + 1], h[idx + 1] + amount * 0.62);
    if (idx > 1) h[idx - 2] = Math.min(entry.maxH * entry.contour[idx - 2], h[idx - 2] + amount * 0.25);
    if (idx < entry.cols - 2) h[idx + 2] = Math.min(entry.maxH * entry.contour[idx + 2], h[idx + 2] + amount * 0.25);
    entry.dirty = true;
  }

  function relaxPowder(entry) {
    const h = entry.heights;
    const n = entry.cols;
    for (let i = 1; i < n - 1; i++) {
      const avg = (h[i - 1] + h[i] * 2 + h[i + 1]) * 0.25;
      h[i] = h[i] * 0.88 + avg * 0.12;
    }
  }

  function drawSnowDrift(entry) {
    const c = entry.canvas;
    const cssW = Math.max(20, Math.round(c.clientWidth));
    const cssH = Math.max(16, Math.round(c.clientHeight));
    if (entry.needsResize || c.width !== Math.floor(cssW * dpr) || c.height !== Math.floor(cssH * dpr)) {
      c.width = Math.floor(cssW * dpr);
      c.height = Math.floor(cssH * dpr);
      entry.needsResize = false;
    }
    const g = entry.ctx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);

    let maxPresent = 0;
    for (let i = 0; i < entry.cols; i++) {
      if (entry.heights[i] > maxPresent) maxPresent = entry.heights[i];
    }
    if (maxPresent < 0.25) return;

    const baseY = entry.baseY; // Baseline where snow meets top border of button/footer
    const stepX = cssW / (entry.cols - 1);

    // 1) Soft cool ice shadow cast downward onto button/footer edge (makes snow pop on white buttons!)
    g.save();
    g.beginPath();
    g.moveTo(0, baseY + 1);
    for (let i = 0; i < entry.cols; i++) {
      const x = i * stepX;
      const y = baseY - entry.heights[i];
      if (i === 0) g.lineTo(x, y);
      else {
        const px = (i - 1) * stepX;
        const py = baseY - entry.heights[i - 1];
        g.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
      }
    }
    g.lineTo(cssW, baseY - entry.heights[entry.cols - 1]);
    // Gentle organic bottom overhang draping 2–4px over top lip
    for (let i = entry.cols - 1; i >= 0; i--) {
      const x = i * stepX;
      const ratio = entry.heights[i] / entry.maxH;
      const drape = ratio > 0.12
        ? Math.min(entry.maxDrape, ratio * entry.maxDrape * (0.7 + 0.3 * Math.sin(i * 0.85 + entry.seed)))
        : 0;
      g.lineTo(x, baseY + drape);
    }
    g.closePath();

    const grad = g.createLinearGradient(0, baseY - entry.maxH, 0, baseY + entry.maxDrape + 1);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.62, '#f2f7ff');
    grad.addColorStop(1, '#dbeafe');

    g.shadowColor = 'rgba(30, 64, 175, 0.24)';
    g.shadowBlur = 4;
    g.shadowOffsetY = 2;
    g.fillStyle = grad;
    g.fill();

    // Crisp icy rim stroke so snow pillow reads clearly even on pure white buttons
    g.shadowColor = 'transparent';
    g.lineWidth = 0.9;
    g.strokeStyle = 'rgba(147, 197, 253, 0.72)';
    g.stroke();

    // Subtle sunlit top-crest bright highlight
    g.beginPath();
    for (let i = 1; i < entry.cols - 1; i++) {
      const x = i * stepX;
      const y = baseY - entry.heights[i] + 1.1;
      if (i === 1) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.lineWidth = 1.3;
    g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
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

    const cols = 32;
    const seed = Math.random() * Math.PI * 2;
    const entry = {
      el,
      canvas: c,
      ctx: c.getContext('2d'),
      cols,
      heights: new Float32Array(cols),
      contour: makeContourWeights(cols, seed),
      seed,
      maxH: 12.5,
      baseY: 14,
      maxDrape: 3.6,
      startedAt: performance.now(),
      dirty: true,
      needsResize: true
    };
    // Subtle starting dusting so visitors immediately notice snow landing
    for (let i = 0; i < cols; i++) {
      entry.heights[i] = entry.maxH * entry.contour[i] * 0.14;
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

    const cols = 88;
    const seed = Math.random() * Math.PI * 2;
    const entry = {
      el,
      canvas: c,
      ctx: c.getContext('2d'),
      cols,
      heights: new Float32Array(cols),
      contour: makeContourWeights(cols, seed),
      seed,
      maxH: 21,
      baseY: 23,
      maxDrape: 5,
      startedAt: performance.now(),
      dirty: true,
      needsResize: true
    };
    for (let i = 0; i < cols; i++) {
      entry.heights[i] = entry.maxH * entry.contour[i] * 0.24;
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
      if (r.width > 10 && r.height > 10 && r.bottom > -20 && r.top < vh + 20) {
        list.push({ rect: r, entry, deposit: 0.42 });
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
    const duration = BASE_ACCUMULATION_MS / speedMultiplier;
    const elapsed = Math.max(0, now - entry.startedAt);
    const linear = Math.min(1, elapsed / duration);
    // Natural floor curve over 5 minutes while preserving organic bumps from direct flake landings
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

    // 1) Update & draw falling snowflakes + real landing collisions on buttons & footer
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const prevY = f.y;
      f.phase += f.swayFreq;
      f.x += f.vx + Math.sin(f.phase) * f.swayAmp;
      f.y += f.vy;

      // Check real landing on any visible button or footer top surface
      let landed = false;
      for (let t = 0; t < visibleTargets.length; t++) {
        const tgt = visibleTargets[t];
        const r = tgt.rect;
        if (
          f.x >= r.left + 2 &&
          f.x <= r.right - 2 &&
          prevY <= r.top + 3 &&
          f.y >= r.top - 3
        ) {
          const normX = (f.x - r.left) / r.width;
          depositSnow(tgt.entry, normX, tgt.deposit * (0.65 + f.r * 0.18));
          relaxPowder(tgt.entry);
          // Tiny landing puff
          shedParticles.push({
            x: f.x,
            y: r.top - 1,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -0.35 - Math.random() * 0.45,
            gravity: 0.04,
            r: 1.1,
            alpha: 0.65,
            decay: 0.05
          });
          flakes[i] = makeFlake(false);
          landed = true;
          break;
        }
      }
      if (landed) continue;

      if (f.y > vh + 10) {
        flakes[i] = makeFlake(false);
        continue;
      }
      if (f.x < -12) f.x = vw + 10;
      if (f.x > vw + 12) f.x = -10;

      // Crisp snowflake visible on BOTH light white backgrounds and dark blue buttons
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r + 0.9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(147, 197, 253, ${(f.alpha * 0.36).toFixed(2)})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
      ctx.fill();
    }

    // 2) Draw falling snow clumps when buttons are clicked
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
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(147, 197, 253, ${(p.alpha * 0.38).toFixed(2)})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha.toFixed(2)})`;
      ctx.fill();
    }

    // 3) Periodic organic growth + redraw dirty button/footer snowdrifts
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
