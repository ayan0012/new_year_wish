/* ============================================================
   Fireworks — hand-painted in canvas, no libraries.
   Shells: peony, chrysanthemum, willow, kamuro (gold brocade),
   ring, double ring, palm, crossette (splitting comets), strobe,
   pinwheel & hearts. Small volleys join in every few seconds.
   Tap / click anywhere on the night sky to set one off yourself.
   ============================================================ */
(() => {
  'use strict';

  const canvas = document.getElementById('fireworks');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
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
  const STROBE_PALETTES = [PALETTES[2], PALETTES[0], PALETTES[5]];
  const GOLD_TONES = ['#ffe0a0', '#ffd27d', '#fff0c9', '#f6bb7c', '#ffcf8a'];
  const HEART_TONES = ['#ff7fae', '#ff6e9d', '#ff9cbe', '#ffb8d0', '#ff7fae', '#ff6e9d', '#ffd58a'];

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
  let maxParticles = 2100;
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
  let nextLaunchAt = 0.3;
  let nextVolleyAt = 6;
  let launchIndex = 0;
  let lastBoom = 0;
  let burstCount = 0;
  let lastDustAt = 0;
  let resizeTimer = 0;
  let frameAvg = 1 / 60;
  let slowTime = 0;

  /* ---------- Sizing ---------- */
  function resize() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    const mobile = W < 700;
    DPR = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    quality = W < 640 ? 0.62 : W < 1024 ? 0.8 : 1;
    maxParticles = mobile ? 1700 : 3800;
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
      splitAt: options.splitAt || 0,
    });
  }

  function pickPalette(kind) {
    if (kind === 'heart') return pick(HEART_PALETTES);
    if (kind === 'willow' || kind === 'kamuro' || kind === 'chrysanthemum' || kind === 'palm') return pick(WARM_PALETTES);
    if (kind === 'strobe') return pick(STROBE_PALETTES);
    return pick(PALETTES);
  }

  function pickKind() {
    burstCount += 1;
    if (burstCount % 4 === 0) return 'heart';
    const r = Math.random();
    if (r < 0.15) return 'peony';
    if (r < 0.27) return 'chrysanthemum';
    if (r < 0.35) return 'willow';
    if (r < 0.42) return 'kamuro';
    if (r < 0.51) return 'ring';
    if (r < 0.58) return 'doubleRing';
    if (r < 0.67) return 'palm';
    if (r < 0.76) return 'crossette';
    if (r < 0.84) return 'strobe';
    if (r < 0.91) return 'pinwheel';
    return 'heart';
  }

  /* ---------- Burst recipes ---------- */
  function buildBurst(list, x, y, kind, palette, countScale) {
    const unit = Math.min(W, H);
    const mobile = W < 700;
    const scale = 1.7 * quality * (countScale === undefined ? 1 : countScale);
    const base = unit * (mobile ? 0.44 : 0.42) * (countScale === undefined ? 1 : Math.min(1.18, countScale)) + Math.random() * unit * 0.06;
    const colors = palette.colors;
    const main = colors[0];
    const accent = colors[2] || colors[0];
    const n = (min, max) => Math.max(10, Math.round(rand(min, max) * scale));

    if (kind === 'peony') {
      const total = n(88, 116);
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.07, 0.07);
        const speed = base * Math.sqrt(rand(0.08, 1));
        const color = Math.random() < 0.62 ? main : pick(colors);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color, rand(1.3, 2), rand(1.7, 3), {
          drag: 1.55,
          gravity: 68,
          flicker: Math.random() < 0.16,
          star: Math.random() < 0.12,
        });
      }
      // a few bright pollen sparks in the middle
      const core = n(10, 16);
      for (let i = 0; i < core; i += 1) {
        const angle = rand(0, TAU);
        const speed = base * 0.3 * Math.sqrt(rand(0.05, 1));
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, '#fff5e0', rand(0.8, 1.3), rand(1.6, 2.2), {
          drag: 1.8,
          gravity: 50,
          flicker: true,
          star: Math.random() < 0.3,
        });
      }
      return;
    }

    if (kind === 'chrysanthemum') {
      const total = n(88, 114);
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
      const total = n(68, 90);
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.06, 0.06);
        const speed = base * rand(0.45, 0.95);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pick(GOLD_TONES), rand(2.5, 3.3), rand(2.1, 3), {
          drag: 1.14,
          gravity: 112,
          flicker: Math.random() < 0.42,
          star: Math.random() < 0.12,
        });
      }
      return;
    }

    if (kind === 'kamuro') {
      // Dense golden brocade: heavy, slow, glittering all the way down.
      const total = n(120, 148);
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.08, 0.08);
        const speed = base * Math.sqrt(rand(0.1, 1.05));
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pick(GOLD_TONES), rand(2.9, 3.8), rand(1.7, 2.6), {
          drag: 1.18,
          gravity: 104,
          flicker: Math.random() < 0.46,
          star: Math.random() < 0.1,
        });
      }
      return;
    }

    if (kind === 'ring') {
      const total = n(62, 78);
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
      const core = n(22, 30);
      for (let i = 0; i < core; i += 1) {
        const angle = rand(0, TAU);
        const speed = base * 0.36 * Math.sqrt(rand(0.05, 1));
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
      const outer = n(56, 68);
      for (let i = 0; i < outer; i += 1) {
        const angle = (i / outer) * TAU + rand(-0.02, 0.02);
        const speed = base * rand(0.94, 1.02);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, main, rand(1.35, 1.8), rand(1.9, 2.6), {
          drag: 1.6,
          gravity: 54,
          star: Math.random() < 0.1,
        });
      }
      const inner = n(38, 48);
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

    if (kind === 'palm') {
      // A handful of thick, drooping arms — like a palm tree of fire.
      const arms = n(11, 15);
      const body = pick(GOLD_TONES);
      const tip = pick(['#ffb3c4', '#fff0cf', '#ffd58a']);
      for (let a = 0; a < arms; a += 1) {
        const angle = (a / arms) * TAU + rand(-0.09, 0.09);
        const speed = base * rand(0.86, 1.06);
        const strands = 4;
        for (let s = 0; s < strands; s += 1) {
          const jitter = (s - (strands - 1) / 2) * 0.035;
          const sp = speed * (1 - s * 0.045);
          addParticle(
            list,
            x + rand(-2, 2),
            y + rand(-2, 2),
            Math.cos(angle + jitter) * sp,
            Math.sin(angle + jitter) * sp,
            s === 0 ? tip : body,
            rand(1.7, 2.5),
            s === 0 ? rand(2.6, 3.4) : rand(1.6, 2.4),
            { drag: 1.05, gravity: 118, flicker: s === 0 && Math.random() < 0.5, star: s === 0 && Math.random() < 0.35 }
          );
        }
      }
      return;
    }

    if (kind === 'crossette') {
      // Comets that split into little crosses halfway through their flight.
      const total = n(16, 22);
      const tones = [colors[0], colors[1], colors[2] || '#ffffff', colors[3] || '#ffe7c2'];
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * TAU + rand(-0.06, 0.06);
        const speed = base * rand(0.9, 1.04);
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, tones[i % 2], rand(1.2, 1.45), rand(2.6, 3.4), {
          drag: 1.32,
          gravity: 46,
          splitAt: rand(0.5, 0.62),
        });
      }
      const dust = n(26, 34);
      for (let i = 0; i < dust; i += 1) {
        const angle = rand(0, TAU);
        const speed = base * 0.3 * Math.sqrt(rand(0.05, 1));
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pick(tones), rand(0.7, 1.1), rand(1.4, 2), {
          drag: 1.8,
          gravity: 40,
          flicker: true,
        });
      }
      return;
    }

    if (kind === 'strobe') {
      // A hanging cloud of glitter that blinks in and out.
      const total = n(140, 174);
      const silvers = ['#fff6e4', '#ffe7b8', '#ffd58a', '#ffc2d2', '#e8f1ff'];
      for (let i = 0; i < total; i += 1) {
        const angle = i * 2.39996 + rand(-0.1, 0.1);
        const speed = base * Math.sqrt(rand(0.06, 0.92));
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pick(silvers), rand(1.5, 2.1), rand(1.5, 2.3), {
          drag: 2.25,
          gravity: 42,
          flicker: true,
          star: Math.random() < 0.16,
        });
      }
      return;
    }

    if (kind === 'pinwheel') {
      // Curved arms of two alternating colours, spinning out from the core.
      const arms = n(6, 8);
      const perArm = n(13, 16);
      const first = colors[0];
      const second = pick([colors[1], colors[2] || '#ffffff', '#ffffff']);
      const curl = rand(0.95, 1.45) * (Math.random() < 0.5 ? 1 : -1);
      for (let a = 0; a < arms; a += 1) {
        const armAngle = (a / arms) * TAU;
        for (let k = 0; k < perArm; k += 1) {
          const t = (k + 0.6) / perArm;
          const angle = armAngle + curl * t * 0.95;
          const speed = base * (0.35 + 0.7 * t) * rand(0.94, 1.03);
          addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, a % 2 === 0 ? first : second, rand(1.45, 1.95), rand(1.8, 2.6), {
            drag: 1.55,
            gravity: 58,
            flicker: Math.random() < 0.18,
            star: k === perArm - 1 && Math.random() < 0.5,
          });
        }
      }
      const core = n(12, 18);
      for (let i = 0; i < core; i += 1) {
        const angle = rand(0, TAU);
        const speed = base * 0.22 * Math.sqrt(rand(0.05, 1));
        addParticle(list, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, '#fff3dc', rand(0.8, 1.2), rand(1.5, 2.1), {
          drag: 1.8,
          gravity: 48,
          flicker: true,
          star: Math.random() < 0.3,
        });
      }
      return;
    }

    // Heart
    const total = n(96, 118);
    const heartSize = unit * (mobile ? 0.2 : 0.18) * rand(0.92, 1.08);
    for (let i = 0; i < total; i += 1) {
      const t = (i / total) * TAU;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const jitter = rand(0.95, 1.04);
      const vx = (hx / 16) * heartSize * 1.65 * jitter;
      const vy = (hy / 17) * heartSize * 1.65 * jitter;
      addParticle(list, x, y, vx, vy, pick(HEART_TONES), rand(1.85, 2.25), rand(2.1, 3.1), {
        drag: 1.45,
        gravity: 18,
        flicker: Math.random() < 0.28,
        star: Math.random() < 0.22,
      });
    }
    const fill = n(18, 24);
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

  function splitParticle(p) {
    const speed = Math.hypot(p.vx, p.vy) || 1;
    const heading = Math.atan2(p.vy, p.vx);
    const pieces = 3;
    for (let i = 0; i < pieces; i += 1) {
      const angle = heading + (i - 1) * rand(0.52, 0.74);
      const sp = speed * rand(0.82, 1.05);
      addParticle(
        particles,
        p.x,
        p.y,
        Math.cos(angle) * sp,
        Math.sin(angle) * sp,
        i === 1 ? '#fff2d8' : p.color,
        rand(0.7, 1.05),
        rand(1.6, 2.3),
        { drag: 1.9, gravity: 74, flicker: Math.random() < 0.3, star: Math.random() < 0.55 }
      );
    }
  }

  function explode(rocket) {
    const x = rocket.targetX;
    const y = rocket.targetY;
    const scale = rocket.scale || 1;
    flashes.push({
      x,
      y,
      radius: Math.min(W, H) * (rocket.kind === 'heart' ? rand(0.16, 0.2) : rand(0.12, 0.17)) * Math.min(1.25, scale),
      color: rocket.palette.colors[0],
      life: 0.45,
      maxLife: 0.45,
    });
    buildBurst(particles, x, y, rocket.kind, rocket.palette, scale);
    // boom.mp3 for the background fireworks. 0.6 is the loudness (0 to 1). The finale has its own sounds.
    if (window.SFX && document.body.dataset.chapter !== 'finale' && performance.now() - lastBoom > 400) {
      lastBoom = performance.now();
      window.SFX.boom(0.2);
    }
  }

  /* ---------- Launching ---------- */
  function makeRocket(targetX, targetY, duration, kind, palette, scale) {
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
      scale: scale || 1,
      emitAt: 0,
    };
  }

  function launchOne(kind, palette, target, duration, scale) {
    rockets.push(makeRocket(target.x, target.y, duration, kind, palette || pickPalette(kind), scale));
  }

  function autoTarget() {
    const compact = W < 700;
    const medium = W >= 700 && W < 1150;
    const sideBias = mode === 'letter' ? 0.9 : mode === 'moment' ? 0.82 : mode === 'flowers' ? 0.86 : 0.55;
    const useSide = Math.random() < sideBias;
    const left = Math.random() < 0.5;
    let x;

    if (compact) {
      // Small screens: keep the whole bloom on stage.
      x = rand(0.28, 0.72) * W;
    } else if (medium) {
      x = useSide ? (left ? rand(0.12, 0.26) : rand(0.74, 0.88)) * W : rand(0.34, 0.66) * W;
    } else {
      // The album takes up the middle of the stage: bloom in the sky beside it.
      x = useSide ? (left ? rand(0.08, 0.22) : rand(0.78, 0.92)) * W : rand(0.32, 0.68) * W;
    }

    let y;
    if (mode === 'letter' && compact) {
      // On phones the letter is the star: keep fireworks high & quiet in the sky.
      y = rand(0.05, 0.15) * H;
    } else if (mode === 'letter') {
      y = useSide ? rand(0.18, 0.36) * H : rand(0.14, 0.26) * H;
    } else if (mode === 'flowers') {
      // Keep the bouquet the star: blooms drift to the sides or above it.
      if (compact) y = rand(0.05, 0.16) * H;
      else y = useSide ? rand(0.16, 0.38) * H : rand(0.1, 0.22) * H;
    } else if (mode === 'moment') {
      if (compact) y = rand(0.06, 0.2) * H; // above the album on phones
      else if (!useSide) y = rand(0.12, 0.25) * H;
      else y = rand(0.14, 0.44) * H;
    } else if (compact) {
      y = rand(0.14, 0.34) * H;
    } else {
      y = rand(0.16, 0.42) * H;
    }
    return { x, y };
  }

  function autoInterval() {
    const compact = W < 700;
    if (mode === 'letter') return compact ? rand(1.7, 2.8) : rand(1.25, 2.15);
    if (mode === 'flowers') return compact ? rand(1.5, 2.4) : rand(1.1, 1.9);
    if (mode === 'moment') return compact ? rand(0.85, 1.5) : rand(0.65, 1.25);
    return compact ? rand(0.7, 1.3) : rand(0.5, 1.05);
  }

  function launchAuto() {
    let kind;
    let palette;
    let scale = 1;

    if (launchIndex === 0) {
      kind = 'peony';
      palette = PALETTES[2];
      scale = 1.28;
    } else if (launchIndex === 1) {
      kind = 'heart';
      palette = PALETTES[1];
      scale = 1.08;
    } else if (launchIndex === 2) {
      kind = 'ring';
      palette = PALETTES[3];
      scale = 1.05;
    } else if (launchIndex === 3) {
      kind = 'palm';
      palette = PALETTES[0];
    } else {
      kind = pickKind();
      palette = pickPalette(kind);
    }
    launchIndex += 1;

    launchOne(kind, palette, autoTarget(), rand(0.95, 1.3), scale);

    if (launchIndex === 2) {
      // Opening flourish: a rose heart with a soft golden willow beside it.
      launchOne('willow', pickPalette('willow'), autoTarget(), rand(0.9, 1.2));
    } else if (launchIndex === 4) {
      launchOne('pinwheel', pickPalette('pinwheel'), autoTarget(), rand(0.95, 1.25));
    }

    if (launchIndex <= 4) {
      nextLaunchAt = clock + rand(0.36, 0.56);
      return;
    }

    nextLaunchAt = clock + autoInterval();

    // Every few seconds a little volley answers the solo shells.
    if (mode !== 'letter' && mode !== 'flowers' && clock >= nextVolleyAt) {
      nextVolleyAt = clock + rand(6.5, 10.5);
      const extras = ['heart', 'palm', 'crossette', 'doubleRing', 'kamuro', 'pinwheel', 'strobe'];
      const count = mode === 'wish' ? (Math.random() < 0.55 ? 3 : 2) : Math.random() < 0.35 ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        const extraKind = Math.random() < 0.45 ? 'heart' : pick(extras);
        launchOne(extraKind, pickPalette(extraKind), autoTarget(), rand(0.95, 1.35));
      }
    } else if (nextVolleyAt < clock - 20) {
      nextVolleyAt = clock + rand(8, 12);
    }
  }

  // Tap / click: set one off right where you touched. `forcedKind` is for tests.
  function launchAt(clientX, clientY, forcedKind) {
    if (reduced) return;
    const targetX = Math.max(W * 0.06, Math.min(W * 0.94, clientX));
    const targetY = Math.max(H * 0.09, Math.min(H * 0.74, clientY));
    const kind = forcedKind || (Math.random() < 0.36 ? 'heart' : pickKind());
    launchOne(kind, pickPalette(kind), { x: targetX, y: targetY }, rand(0.5, 0.76), 1.05);
    spawnDust(targetX, targetY, 8, 1.5);
    nextLaunchAt = Math.max(nextLaunchAt, clock + 0.32);
  }

  // A single quick bloom near the top corner — used when an album page turns.
  function celebrate(side) {
    if (reduced) return;
    const compact = W < 700;
    const left = side === 0;
    let tx;
    let ty;
    if (compact) {
      tx = rand(0.26, 0.74) * W;
      ty = rand(0.06, 0.14) * H;
    } else if (mode === 'letter') {
      tx = (left ? rand(0.16, 0.34) : rand(0.66, 0.84)) * W;
      ty = rand(0.14, 0.24) * H;
    } else {
      tx = (left ? rand(0.08, 0.2) : rand(0.8, 0.92)) * W;
      ty = rand(0.1, 0.24) * H;
    }
    const kind = pick(['heart', 'willow', 'peony', 'pinwheel', 'ring', 'chrysanthemum']);
    launchOne(kind, pickPalette(kind), { x: tx, y: ty }, rand(0.55, 0.8), 1);
  }

  // A celebratory handful of shells all at once (buttons, arriving at the letter).
  function volley(count) {
    if (reduced) return;
    const total = Math.max(1, Math.min(6, count || 3));
    const kinds = ['peony', 'palm', 'ring', 'crossette', 'pinwheel', 'willow', 'doubleRing', 'kamuro', 'strobe'];
    for (let i = 0; i < total; i += 1) {
      const kind = i === 0 ? 'heart' : kinds[(i + ((Math.random() * 3) | 0)) % kinds.length];
      launchOne(kind, pickPalette(kind), autoTarget(), rand(0.8, 1.15) + i * 0.04, i === 0 ? 1.1 : 1);
    }
    nextLaunchAt = Math.min(nextLaunchAt, clock + rand(0.45, 0.8));
  }

  /* ---------- Sparkling cursor dust ---------- */
  function spawnDust(x, y, count, energy) {
    if (reduced) return;
    const power = energy || 1;
    for (let i = 0; i < count; i += 1) {
      if (dust.length > 150) dust.shift();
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
        drag: 1.6,
        gravity: 65,
        flicker: false,
        star: false,
        splitAt: 0,
      });
    }
  }

  /* ---------- Simulation ---------- */
  const STEP = 1 / 60;

  function drawParticle(p, alphaScale) {
    const lifeRatio = Math.max(0, p.life / p.maxLife);
    let alpha = Math.min(1, lifeRatio * 2.4) * (0.5 + 0.5 * lifeRatio);
    if (p.flicker && lifeRatio < 0.68) {
      alpha *= 0.24 + 0.76 * Math.abs(Math.sin(p.phase + p.life * 34));
    }
    alpha *= alphaScale === undefined ? 1 : alphaScale;
    if (alpha <= 0.01) return;
    // Off-screen sparks are invisible; skip drawing them but keep simulating.
    if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) return;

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
    while (r.emitAt > 0.016) {
      r.emitAt -= 0.016;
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
    const rawDt = (ts - lastTs) / 1000;
    const dt = Math.min(0.045, Math.max(0.001, rawDt));
    lastTs = ts;
    clock += dt;

    // If the device is struggling with all this sparkle, quietly lighten the load.
    frameAvg = frameAvg * 0.94 + Math.min(rawDt, 0.12) * 0.06;
    slowTime += dt;
    if (slowTime > 1.2) {
      slowTime = 0;
      if (frameAvg > 0.024 && quality > 0.5) {
        quality = Math.max(0.5, quality * 0.84);
        maxParticles = Math.max(900, Math.round(maxParticles * 0.82));
        if (particles.length > maxParticles) particles.splice(0, particles.length - maxParticles);
      }
    }

    /* Auto-launch a new firework every little while */
    if (clock >= nextLaunchAt) {
      const limit = mode === 'letter' || mode === 'flowers' ? (W < 700 ? 1 : 2) : W < 700 ? 3 : 6;
      if (rockets.length < limit) launchAuto();
      else nextLaunchAt = clock + rand(0.3, 0.6);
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
      if (p.life <= 0 || (p.splitAt && p.life <= p.maxLife * p.splitAt)) {
        if (p.life > 0 && p.splitAt) splitParticle(p);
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
      { x: W * 0.52, y: H * 0.14, kind: 'palm', palette: PALETTES[0], seconds: 0.72 },
      { x: W * 0.2, y: H * 0.28, kind: 'peony', palette: PALETTES[2], seconds: 0.74 },
      { x: W * 0.8, y: H * 0.24, kind: 'heart', palette: PALETTES[1], seconds: 0.86 },
      { x: W * 0.72, y: H * 0.46, kind: 'willow', palette: PALETTES[0], seconds: 0.95 },
      { x: W * 0.12, y: H * 0.48, kind: 'ring', palette: PALETTES[3], seconds: 0.8 },
    ];

    bursts.forEach((b) => {
      const list = [];
      buildBurst(list, b.x, b.y, b.kind, b.palette, 0.82);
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
    if (running || reduced || document.documentElement.classList.contains('is-gated')) return;
    running = true;
    lastTs = 0;
    frameAvg = 1 / 60;
    slowTime = 0;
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
    burstCount = 0;
    nextLaunchAt = 0.3;
    nextVolleyAt = rand(5.5, 8.5);
    frameAvg = 1 / 60;
    slowTime = 0;
  }

  function setMode(nextMode) {
    if (!nextMode || nextMode === mode) return;
    mode = nextMode;
    if (clock > nextLaunchAt - 0.2) nextLaunchAt = clock + rand(0.25, 0.8);
  }

  /* ---------- Gentle interactions ---------- */
  function isInteractive(target) {
    return (
      target instanceof Element &&
      Boolean(target.closest('a, button, input, textarea, select, label, [role="button"], .album__stage'))
    );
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
      if (now - lastDustAt < 55) return;
      lastDustAt = now;
      spawnDust(event.clientX + rand(-3, 3), event.clientY + rand(-3, 3), 1, 0.6);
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
    if (document.hidden) {
      stopLoop();
    } else if (!reduced) {
      startLoop();
    }
  });

  window.addEventListener('gate:open', startLoop);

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
    celebrate,
    volley,
  };
})();