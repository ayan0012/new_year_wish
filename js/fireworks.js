/* ============================================================
   Fireworks — hand-painted in canvas, no libraries.
   Types: peony, chrysanthemum, willow, ring, double ring & hearts.
   Tap / click anywhere on the night sky to set one off yourself.
   ============================================================ */
(() => {
  'use strict';

  const canvas = document.getElementById('fireworks');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const TAU = Math.PI * 2;
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[(Math.random() * list.length) | 0];
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarseQuery = window.matchMedia('(pointer: coarse)');

  const PALETTES = [
    { main: '#ffd58a', colors: ['#ffd58a', '#ffbb73', '#ffeac7', '#f8adbc'] }, // champagne
    { main: '#ff9fbb', colors: ['#ffb3c9', '#ff86a8', '#ffe0e6', '#ffe7c2'] }, // rose
    { main: '#f7d08e', colors: ['#f7d08e', '#fff1cf', '#e8b56c', '#ffffff'] }, // gold
    { main: '#c9b4ff', colors: ['#c9b4ff', '#a78bfa', '#ffc2dd', '#fff1d6'] }, // lavender
    { main: '#ffb38a', colors: ['#ffc09a', '#ff9a76', '#ffe6bf', '#f9b5c7'] }, // peach
    { main: '#a9d8ff', colors: ['#bfe3ff', '#93c3ff', '#ffe4b8', '#ffc4d6'] }, // icy blue
  ];
  const HEART_PALETTES = [PALETTES[1], PALETTES[1], PALETTES[0], PALETTES[4]];
  const WARM_PALETTES = [PALETTES[2], PALETTES[0], PALETTES[4], PALETTES[5]];

  const rgbCache = new Map();
  function rgba(hex, alpha) {
    let rgb = rgbCache.get(hex);
    if (!rgb) {
      const value = hex.replace('#', '');
      const full = value.length === 3 ? value.replace(/./g, '$&$&') : value;
      const num = parseInt(full, 16);
      rgb = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
      rgbCache.set(hex, rgb);
    }
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
  }

  /* ---------- State ---------- */
  let W = 0;
  let H = 0;
  let DPR = 1;
  let quality = 1;
  let maxParticles = 1400;
  let particles = [];
  let dust = [];
  let rockets = [];
  let flashes = [];
  let mode = 'wish';
  let reduced = reduceQuery.matches;
  let running = false;
  let rafId = 0;
  let lastTs = 0;
  let clock = 0;
  let nextLaunchAt = 0.25;
  let launchIndex = 0;
  let burstCount = 0;
  let lastDustAt = 0;
  let resizeTimer = 0;

  /* ---------- Sizing ---------- */
  function resize() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    const mobile = W < 700;
    DPR = Math.min(window.devicePixelRatio || 1, mobile ? 2 : 1.75);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    quality = W < 640 ? 0.6 : W < 1024 ? 0.8 : 1;
    maxParticles = mobile ? 720 : 1500;
  }

  /* ---------- Particle helpers ---------- */
  function addParticle(list, x, y, vx, vy, color, life, size, opts) {
    if (list === particles && particles.length >= maxParticles) return;
    const options = opts || {};
    list.push({
      x,
      y,
      px: x,
      py: y,
      vx,
      vy,
      color,
      life,
      maxLife: life,
      size,
      drag: options.drag === undefined ? 1.6 : options.drag,
      gravity: options.gravity === undefined ? 65 : options.gravity,
      flicker: Boolean(options.flicker),
      star: Boolean(options.star),
      phase: Math.random() * TAU,
    });
  }

  function pickPalette(kind) {
    if (kind === 'heart') return pick(HEART_PALETTES);
    if (kind === 'willow' || kind === 'chrysanthemum') return pick(WARM_PALETTES);
    return pick(PALETTES);
  }

  function pickKind() {
    burstCount += 1;
    if (burstCount % 5 === 0) return 'heart';
    const r = Math.random();
    if (r < 0.3) return 'peony';
    if (r < 0.5) return 'chrysanthemum';
    if (r < 0.67) return 'ring';
    if (r < 0.8) return 'doubleRing';
    if (r < 0.9) return 'willow';
    return 'heart';
  }

  /* ---------- Burst recipes ---------- */
  function buildBurst(list, x, y, kind, palette, countScale) {
    const unit = Math.min(W, H);
    const mobile = W < 700;
    const scale = quality * (countScale === undefined ? 1 : countScale);
    const base = unit * (mobile ? 0.42 : 0.39) + Math.random() * unit * 0.065;
    const colors = palette.colors;
    const main = colors[0];
    const accent = colors[2];
    const n = (min, max) => Math.max(10, Math.round(rand(min, max) * scale));

    if (kind === 'peony') {
      const total = n(70, 98);
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.07, 0.07);
        const speed = base * Math.sqrt(rand(0.08, 1));
        const color = Math.random() < 0.62 ? main : pick(colors);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color, rand(1.25, 1.95), rand(1.7, 3), {
          drag: 1.55,
          gravity: 68,
          flicker: Math.random() < 0.16,
          star: Math.random() < 0.12,
        });
      }
      return;
    }

    if (kind === 'chrysanthemum') {
      const total = n(76, 104);
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.05, 0.05);
        const speed = base * rand(0.55, 1.02);
        const color = Math.random() < 0.58 ? main : pick(colors);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color, rand(2, 2.8), rand(2.1, 3.1), {
          drag: 1.42,
          gravity: 86,
          flicker: Math.random() < 0.22,
          star: Math.random() < 0.2,
        });
      }
      return;
    }

    if (kind === 'willow') {
      const total = n(64, 86);
      const golds = ['#ffe0a0', '#ffd27d', '#fff0c9', '#f6bb7c'];
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.06, 0.06);
        const speed = base * rand(0.45, 0.95);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pick(golds), rand(2.5, 3.3), rand(2.1, 3), {
          drag: 1.14,
          gravity: 112,
          flicker: Math.random() < 0.42,
          star: Math.random() < 0.12,
        });
      }
      return;
    }

    if (kind === 'ring') {
      const total = n(58, 72);
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.025, 0.025);
        const speed = base * rand(0.92, 1.02);
        const color = Math.random() < 0.76 ? main : accent;
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color, rand(1.35, 1.8), rand(1.9, 2.7), {
          drag: 1.6,
          gravity: 52,
          flicker: Math.random() < 0.14,
          star: Math.random() < 0.1,
        });
      }
      const core = n(16, 24);
      for (let i = 0; i < core; i += 1) {
        const angle = rand(0, TAU);
        const speed = base * 0.34 * Math.sqrt(rand(0.05, 1));
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pick(colors), rand(0.9, 1.4), rand(1.7, 2.4), {
          drag: 1.7,
          gravity: 50,
          flicker: true,
          star: Math.random() < 0.2,
        });
      }
      return;
    }

    if (kind === 'doubleRing') {
      const outer = n(52, 64);
      for (let i = 0; i < outer; i += 1) {
        const angle = (i / outer) * TAU + rand(-0.02, 0.02);
        const speed = base * rand(0.94, 1.02);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, main, rand(1.35, 1.8), rand(1.9, 2.6), {
          drag: 1.6,
          gravity: 54,
          star: Math.random() < 0.1,
        });
      }
      const inner = n(34, 44);
      const innerColor = pick([colors[1], colors[2], '#ffffff']);
      for (let i = 0; i < inner; i += 1) {
        const angle = (i / inner) * TAU + 0.2;
        const speed = base * rand(0.58, 0.64);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, innerColor, rand(1.25, 1.7), rand(1.8, 2.4), {
          drag: 1.6,
          gravity: 54,
          flicker: Math.random() < 0.2,
          star: Math.random() < 0.14,
        });
      }
      return;
    }

    // Heart
    const total = n(88, 108);
    const heartSize = unit * (mobile ? 0.19 : 0.17) * rand(0.92, 1.08);
    const heartColors = ['#ff7fae', '#ff6e9d', '#ff9cbe', '#ffb8d0', '#ff7fae', '#ff6e9d', '#ffd58a'];
    for (let i = 0; i < total; i += 1) {
      const t = (i / total) * TAU;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const jitter = rand(0.95, 1.04);
      const vx = (hx / 16) * heartSize * 1.65 * jitter;
      const vy = (hy / 17) * heartSize * 1.65 * jitter;
      addParticle(list, x, y, vx, vy, pick(heartColors), rand(1.85, 2.2), rand(2.1, 3.1), {
        drag: 1.45,
        gravity: 18,
        flicker: Math.random() < 0.28,
        star: Math.random() < 0.22,
      });
    }
    const fill = n(16, 22);
    for (let i = 0; i < fill; i += 1) {
      const angle = rand(0, TAU);
      const speed = heartSize * 0.32 * Math.sqrt(rand(0.05, 1));
      addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pick(['#ffe6c2', '#ffc2d2', '#fff3dd']), rand(0.9, 1.4), rand(1.6, 2.3), {
        drag: 1.5,
        gravity: 20,
        flicker: true,
        star: Math.random() < 0.25,
      });
    }
  }

  function explode(rocket) {
    const x = rocket.targetX;
    const y = rocket.targetY;
    flashes.push({
      x,
      y,
      radius: Math.min(W, H) * (rocket.kind === 'heart' ? rand(0.15, 0.19) : rand(0.11, 0.15)),
      color: rocket.palette.colors[0],
      life: 0.42,
      maxLife: 0.42,
    });
    buildBurst(particles, x, y, rocket.kind, rocket.palette);
  }

  /* ---------- Launching ---------- */
  function makeRocket(targetX, targetY, duration, kind, palette) {
    const startX = Math.max(W * 0.04, Math.min(W * 0.96, targetX + rand(-W * 0.045, W * 0.045)));
    return {
      startX,
      startY: H + 10,
      targetX,
      targetY,
      x: startX,
      y: H + 10,
      prevX: startX,
      prevY: H + 10,
      t: 0,
      dur: duration,
      kind,
      palette: palette || pickPalette(kind),
      emitAt: 0,
    };
  }

  function autoTarget() {
    const sideBias = mode === 'letter' ? 0.86 : mode === 'moment' ? 0.55 : 0.5;
    const useSide = Math.random() < sideBias;
    const left = Math.random() < 0.5;
    let x;

    if (W < 700) {
      // Small screens: keep the whole bloom on stage.
      x = rand(0.27, 0.73) * W;
    } else if (W < 1150) {
      x = useSide ? (left ? rand(0.24, 0.34) : rand(0.66, 0.76)) * W : rand(0.35, 0.65) * W;
    } else {
      x = useSide ? (left ? rand(0.14, 0.3) : rand(0.7, 0.86)) * W : rand(0.31, 0.69) * W;
    }

    let y;
    if (mode === 'letter' && W < 700) {
      // On phones the letter is the star: keep fireworks high & quiet in the sky.
      y = rand(0.05, 0.15) * H;
    } else if (mode === 'letter') {
      y = useSide ? rand(0.22, 0.42) * H : rand(0.17, 0.28) * H;
    } else if (W < 640) {
      y = rand(0.17, 0.37) * H;
    } else {
      y = rand(0.23, 0.46) * H;
    }
    return { x, y };
  }

  function autoInterval() {
    if (mode === 'letter') return W < 700 ? rand(1.9, 3.2) : rand(1.45, 2.65);
    if (mode === 'moment') return rand(1.05, 2.05);
    return rand(0.8, 1.65);
  }

  function launchAuto() {
    let kind;
    let palette;
    if (launchIndex === 0) {
      kind = 'peony';
      palette = PALETTES[2];
    } else if (launchIndex === 1) {
      kind = 'heart';
      palette = PALETTES[1];
    } else if (launchIndex === 2) {
      kind = 'ring';
      palette = PALETTES[3];
    } else {
      kind = pickKind();
      palette = pickPalette(kind);
    }
    launchIndex += 1;

    const target = autoTarget();
    const duration = rand(0.95, 1.35);
    rockets.push(makeRocket(target.x, target.y, duration, kind, palette));

    if (launchIndex === 2 && rockets.length < 2) {
      // A rose heart with a soft golden willow beside it — the opening flourish.
      const second = autoTarget();
      rockets.push(makeRocket(second.x, second.y, rand(0.9, 1.25), 'willow', pickPalette('willow')));
    }

    nextLaunchAt = clock + (launchIndex <= 3 ? rand(0.42, 0.66) : autoInterval());
  }

  function launchAt(clientX, clientY) {
    if (reduced) return;
    const targetX = Math.max(W * 0.06, Math.min(W * 0.94, clientX));
    const targetY = Math.max(H * 0.09, Math.min(H * 0.74, clientY));
    const kind = Math.random() < 0.32 ? 'heart' : pickKind();
    rockets.push(makeRocket(targetX, targetY, rand(0.5, 0.76), kind, pickPalette(kind)));
    spawnDust(targetX, targetY, 6, 1.4);
    nextLaunchAt = Math.max(nextLaunchAt, clock + 0.35);
  }

  /* ---------- Sparkling cursor dust ---------- */
  function spawnDust(x, y, count, energy) {
    if (reduced) return;
    const power = energy || 1;
    for (let i = 0; i < count; i += 1) {
      if (dust.length > 130) dust.shift();
      const angle = rand(0, TAU);
      const speed = rand(8, 42) * power;
      dust.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 8,
        life: rand(0.45, 0.95),
        maxLife: 0.95,
        size: rand(1, 2.2),
        color: pick(['#ffe3b0', '#ffd18c', '#ffb6c5', '#fff4df']),
        phase: Math.random() * TAU,
      });
    }
  }

  /* ---------- Simulation ---------- */
  const STEP = 1 / 60;

  function drawParticle(p, alphaScale) {
    const lifeRatio = Math.max(0, p.life / p.maxLife);
    let alpha = Math.min(1, lifeRatio * 2.4) * (0.5 + 0.5 * lifeRatio);
    if (p.flicker && lifeRatio < 0.62) {
      alpha *= 0.28 + 0.72 * Math.abs(Math.sin(p.phase + p.life * 34));
    }
    alpha *= alphaScale === undefined ? 1 : alphaScale;
    if (alpha <= 0.01) return;

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(0.7, p.size * (0.5 + 0.5 * lifeRatio));
    ctx.beginPath();
    ctx.moveTo(p.px, p.py);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    if (p.star && lifeRatio < 0.72) {
      const s = p.size * (1.4 + 1.6 * (1 - lifeRatio));
      ctx.lineWidth = Math.max(0.7, p.size * 0.5);
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y);
      ctx.lineTo(p.x + s, p.y);
      ctx.moveTo(p.x, p.y - s);
      ctx.lineTo(p.x, p.y + s);
      ctx.stroke();
    }
  }

  function updateParticle(p, dt) {
    p.px = p.x;
    p.py = p.y;
    const friction = Math.exp(-p.drag * dt);
    p.vx *= friction;
    p.vy = p.vy * friction + p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }

  function updateRocket(r, dt) {
    r.t += dt;
    const progress = Math.min(1, r.t / r.dur);
    const eased = 1 - Math.pow(1 - progress, 2);
    r.prevX = r.x;
    r.prevY = r.y;
    r.x = r.startX + (r.targetX - r.startX) * progress;
    r.y = r.startY + (r.targetY - r.startY) * eased;

    // Soft sparkling trail behind the shell.
    r.emitAt += dt;
    while (r.emitAt > 0.018) {
      r.emitAt -= 0.018;
      addParticle(
        particles,
        r.x + rand(-2.2, 2.2),
        r.y + rand(-1, 5),
        rand(-14, 14),
        rand(8, 36),
        Math.random() < 0.65 ? '#ffe6ba' : r.palette.main,
        rand(0.35, 0.75),
        rand(1.1, 2),
        { drag: 2.1, gravity: 38, flicker: Math.random() < 0.35 }
      );
    }
  }

  function renderFrame(ts) {
    if (!running) return;
    rafId = requestAnimationFrame(renderFrame);

    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.045, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    clock += dt;

    /* Auto-launch a new firework every little while */
    if (clock >= nextLaunchAt) {
      const limit = mode === 'letter' ? (W < 700 ? 1 : 2) : W < 700 ? 2 : 3;
      if (rockets.length < limit) launchAuto();
      nextLaunchAt = Math.max(nextLaunchAt + autoInterval(), clock + 0.3);
    }

    /* Fade the previous frame slightly → dreamy trails, transparent background */
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, 1 - Math.exp(-dt * 10))})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    /* Flash glows */
    for (let i = flashes.length - 1; i >= 0; i -= 1) {
      const f = flashes[i];
      f.life -= dt;
      if (f.life <= 0) {
        flashes.splice(i, 1);
        continue;
      }
      const a = f.life / f.maxLife;
      const radius = f.radius * (1.15 - a * 0.18);
      const gradient = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
      gradient.addColorStop(0, rgba(f.color, 0.5 * a));
      gradient.addColorStop(0.35, rgba(f.color, 0.2 * a));
      gradient.addColorStop(1, rgba(f.color, 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(f.x, f.y, radius, 0, TAU);
      ctx.fill();
    }

    /* Cursor dust */
    for (let i = dust.length - 1; i >= 0; i -= 1) {
      const d = dust[i];
      updateParticle(d, dt);
      if (d.life <= 0) {
        dust.splice(i, 1);
        continue;
      }
      drawParticle(d, 0.8);
    }

    /* Rockets */
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const r = rockets[i];
      updateRocket(r, dt);
      if (r.t >= r.dur) {
        explode(r);
        rockets.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#fff2d8';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 14;
      ctx.shadowColor = r.palette.main;
      ctx.beginPath();
      ctx.moveTo(r.prevX, r.prevY);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.1, 0, TAU);
      ctx.fill();
    }

    /* Burst particles */
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      updateParticle(p, dt);
      if (p.life <= 0) {
        // Swap-pop keeps things fast when there are lots of sparks.
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      drawParticle(p);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- A calm, still picture for prefers-reduced-motion ---------- */
  function renderStatic() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    const bursts = [
      { x: W * 0.2, y: H * 0.25, kind: 'peony', palette: PALETTES[2], seconds: 0.72 },
      { x: W * 0.8, y: H * 0.22, kind: 'heart', palette: PALETTES[1], seconds: 0.86 },
      { x: W * 0.72, y: H * 0.43, kind: 'willow', palette: PALETTES[0], seconds: 0.95 },
      { x: W * 0.12, y: H * 0.46, kind: 'ring', palette: PALETTES[3], seconds: 0.8 },
    ];

    bursts.forEach((b) => {
      const list = [];
      buildBurst(list, b.x, b.y, b.kind, b.palette, 0.85);
      const steps = Math.round(b.seconds / STEP);
      for (let s = 0; s < steps; s += 1) {
        for (let i = 0; i < list.length; i += 1) updateParticle(list[i], STEP);
      }

      const gradient = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, Math.min(W, H) * 0.13);
      gradient.addColorStop(0, rgba(b.palette.colors[0], 0.22));
      gradient.addColorStop(1, rgba(b.palette.colors[0], 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(b.x, b.y, Math.min(W, H) * 0.13, 0, TAU);
      ctx.fill();

      list.forEach((p) => {
        if (p.life > 0) drawParticle(p, 0.78);
      });
    });

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- Start / stop ---------- */
  function startLoop() {
    if (running || reduced) return;
    running = true;
    lastTs = 0;
    nextLaunchAt = clock + 0.2;
    rafId = requestAnimationFrame(renderFrame);
  }

  function stopLoop() {
    running = false;
    cancelAnimationFrame(rafId);
    lastTs = 0;
  }

  function clearScene() {
    particles = [];
    dust = [];
    rockets = [];
    flashes = [];
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    clock = 0;
    launchIndex = 0;
    nextLaunchAt = 0.25;
  }

  function setMode(nextMode) {
    if (!nextMode || nextMode === mode) return;
    mode = nextMode;
    if (clock > nextLaunchAt - 0.2) nextLaunchAt = clock + rand(0.25, 0.8);
  }

  /* ---------- Gentle interactions ---------- */
  function isInteractive(target) {
    return target instanceof Element && Boolean(target.closest('a, button, input, textarea, select, label, [role="button"]'));
  }

  window.addEventListener('click', (event) => {
    if (event.button !== 0) return;
    if (isInteractive(event.target)) return;
    launchAt(event.clientX, event.clientY);
  });

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || reduced || coarseQuery.matches) return;
      const now = performance.now();
      if (now - lastDustAt < 65) return;
      lastDustAt = now;
      spawnDust(event.clientX + rand(-3, 3), event.clientY + rand(-3, 3), 1, 0.55);
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      clearScene();
      if (reduced) renderStatic();
      else nextLaunchAt = clock + 0.2;
    }, 160);
  });

  reduceQuery.addEventListener('change', (event) => {
    reduced = event.matches;
    if (reduced) {
      stopLoop();
      clearScene();
      renderStatic();
    } else {
      startLoop();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) lastTs = 0;
  });

  /* ---------- Go! ---------- */
  resize();
  if (reduced) {
    renderStatic();
  } else {
    startLoop();
  }

  window.Fireworks = {
    setChapter: setMode,
    launchAt,
  };
})();
