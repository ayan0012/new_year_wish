/* Chapter transitions, sky lantern chapter, countdown finale. */
(() => {
  'use strict';
  const CONFIG = {
    targetDate: '2027-01-01T12:45:00',         // null = next 1 January, local time. Test: '2026-12-30T23:59:00'
    greetingSize:1.35,
    previewFrom: 10,
    maxLanterns: 24, 
    spawnEvery: 1.6,          // seconds between background lanterns
    minGap: 2.2,              // gap in a lane, in lantern heights
    holdSeconds: 1.8,
    maxChars: 26, maxWords: 3,
    rocketSpacing: 38,        // pixels between the three rockets (bigger = farther apart)
    rocketDrop: 60,           // pixels the left and right rockets stop below the middle one
    riseSeconds: 1.4,         // user-defined launch time: seconds the firework takes to reach the sky before exploding (bigger = slower launch)
    defaultMessage: 'love always',
    names: ['Happy\nNew Year\n2027', 'Niruuu✨', 'Dhruva\n  &\n  Taraaa', 'Rupaaa\n  &\n  Neel', 'Ananya\n  &\n  Ayan'],
    audio: { master: 0.8, music: 1 },
    palettes: { gold: [42, 30, 52], cyan: [188, 200, 170], crimson: [350, 8, 335], multi: [45, 190, 340] },
    palette: 'multi',
    logo: '',                 // optional transparent PNG/SVG: data URL, or a path when served over http(s)
  };
  const $ = (s) => document.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = () => innerWidth < 700;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  /* ---------- Audio: effects go through one limiter; music is music.js ---------- */
  const A = CONFIG.audio;
  window.MUSIC_LEVEL = A.master * A.music;
  const boom = (size = 1) => window.SFX && window.SFX.boom(size);
  const whoosh = (size = 1) => window.SFX && window.SFX.launch(size);

  /* ---------- Chapter transitions ---------- */
  const veil = $('#veil');
  let busy = false;
  document.addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]:not(.skip-link)');
    const to = a && document.getElementById(a.hash.slice(1));
    if (!to || !to.classList.contains('chapter')) return;
    e.preventDefault(); e.stopPropagation();
    if (busy) return;
    busy = true;
    const all = [...document.querySelectorAll('.chapter')];
    const from = document.querySelector('.chapter.is-current') || all[0];
    const root = document.documentElement;
    root.dataset.dir = all.indexOf(to) >= all.indexOf(from) ? 'fwd' : 'back';
    veil.className = 'veil is-on';
    from.classList.add('is-leaving');
    await sleep(still.matches ? 220 : 520);
    root.style.scrollBehavior = 'auto';
    to.classList.remove('is-visible');
    to.scrollIntoView();
    root.style.scrollBehavior = '';
    from.classList.remove('is-leaving');
    history.replaceState(null, '', '#' + to.id);
    void to.offsetWidth;
    to.classList.add('is-visible');
    to.tabIndex = -1; to.focus({ preventScroll: true });
    veil.className = 'veil';
    await sleep(still.matches ? 220 : 600);
    busy = false;
  }, true);

  /* One shared loop for both chapter canvases; idle when neither is visible */
  const stages = [];
  let raf = 0, last = 0, fps = 60;
  function loop(t) {
    const dt = Math.min((t - (last || t)) / 1000, 0.05);
    if (last && t > last) fps += (1000 / (t - last) - fps) * 0.05;
    last = t; raf = 0;
    let any = false;
    for (let i = 0; i < stages.length; i++) {
      const s = stages[i];
      if (!s.on) continue;
      any = true; s.ctx.clearRect(0, 0, s.w, s.h); s.frame(s.ctx, dt, s);
    }
    if (any) raf = requestAnimationFrame(loop);
  }
  function stage(section, canvas, frame, onLeave) {
    const s = { ctx: canvas.getContext('2d'), w: 0, h: 0, on: false, frame };
    const size = () => {
      const r = Math.min(devicePixelRatio || 1, phone() ? 1.5 : 2);
      s.w = canvas.clientWidth; s.h = canvas.clientHeight;
      canvas.width = s.w * r; canvas.height = s.h * r;
      s.ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(([en]) => {
      s.on = en.isIntersecting;
      if (s.on) { size(); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
      else if (onLeave) onLeave();
    }, { threshold: 0.2 }).observe(section);
    stages.push(s);
    return s;
  }

  /* ---------- Hold to light ---------- */
  const input = $('#skInput'), btn = $('#skHold'), hero = $('#skLantern'), label = $('#skText');
  const message = () => input.value.trim().split(/\s+/).slice(0, CONFIG.maxWords).join(' ').slice(0, CONFIG.maxChars) || CONFIG.defaultMessage;
  input.maxLength = CONFIG.maxChars;
  input.placeholder = CONFIG.defaultMessage;
  input.addEventListener('input', () => {
    const words = input.value.split(/\s+/);
    if (words.length > CONFIG.maxWords) input.value = words.slice(0, CONFIG.maxWords).join(' ');
    label.textContent = message();
  });
  label.textContent = message();
  let holding = false, charge = 0, ticking = false, prev = 0, pulse = 0;
  function tick(t) {
    const dt = Math.min((t - prev) / 1000, 0.05); prev = t;
    charge = Math.max(0, Math.min(1, charge + dt / (holding ? CONFIG.holdSeconds : -1.2)));
    hero.parentElement.style.setProperty('--p', charge);
    if (holding && (pulse -= dt) <= 0) { buzz(12); pulse = 0.35; }
    if (charge >= 1) launch();
    ticking = holding || charge > 0;
    if (ticking) requestAnimationFrame(tick);
  }
  function hold(on) {
    if (hero.classList.contains('is-gone')) on = false;
    holding = on;
    btn.classList.toggle('is-held', on);
    if (on && !ticking) { ticking = true; prev = performance.now(); requestAnimationFrame(tick); }
  }
  /* Her lantern joins the ones already flying: same shape, same sky, same float. */
  const mine = [];
  function release(text) {
    const air = $('.sky');
    if (!air) return;
    const el = document.createElement('div'), body = document.createElement('span');
    el.className = 'lantern';
    body.className = 'lantern__body lantern__body--mine';
    body.textContent = text.split(' ').join('\n');
    el.appendChild(body);
    air.appendChild(el);
    mine.push(el);
    if (mine.length > 8) mine.shift().remove();

    // start exactly where the big lantern is
    const from = hero.getBoundingClientRect(), vh = air.clientHeight, vw = air.clientWidth;
    const w = body.offsetWidth, h = body.offsetHeight, time = 32;
    const cy = from.top + from.height / 2;
    const done = Math.max(0, Math.min(0.9, (vh + 130 - h / 2 - cy) / (vh + 260)));
    el.style.left = `${from.left + from.width / 2 - w / 2}px`;
    el.style.setProperty('--time', `${time}s`);
    el.style.setProperty('--wait', `${-done * time}s`);
    el.style.setProperty('--scale', '1');
    el.style.setProperty('--rest', `${Math.max(0, vh - cy - h / 2)}px`);
    if (still.matches) return;
    // shrink to the others' size and drift aside among them
    body.animate([{ transform: `scale(${from.width / w})` }, { transform: 'scale(1)' }], { duration: 4000, easing: 'ease-out' });
    const side = 0.1 + Math.random() * 0.18;
    el.getBoundingClientRect();
    el.style.transition = 'left 9s ease-in-out';
    el.style.left = `${(Math.random() < 0.5 ? side : 1 - side) * vw - w / 2}px`;
  }
  function launch() {
    holding = false; charge = 0; buzz(60);
    hero.parentElement.style.setProperty('--p', 0);
    release(message());
    hero.classList.add('is-gone');
    btn.textContent = 'Your wish is flying ✨';
    setTimeout(() => {
      hero.classList.remove('is-gone');
      btn.textContent = 'Hold to light another';
    }, 3500);
  }
  btn.addEventListener('pointerdown', (e) => { btn.setPointerCapture(e.pointerId); input.blur(); hold(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((t) => btn.addEventListener(t, () => hold(false)));
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) hold(true); } });
  btn.addEventListener('keyup', () => hold(false));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- Live countdown and particle-text fireworks ---------- */
  const count = $('#fnCount'), clockEl = $('#fnClock'), start = $('#fnStart');
  const MAX = phone() ? 320 : 640;   // sparks in the main burst
  const MT = phone() ? 2200 : 3600;   // sparks that write the name
  const TX = new Float32Array(MT), TY = new Float32Array(MT), TD = new Float32Array(MT);
  const X = new Float32Array(MAX), Y = new Float32Array(MAX), VX = new Float32Array(MAX), VY = new Float32Array(MAX);
  const glow = (hue, light) => {
    const el = document.createElement('canvas');
    el.width = el.height = 32;
    const c = el.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, `hsl(${hue} 100% ${light}%)`); g.addColorStop(0.25, `hsl(${hue} 100% 65% / .8)`); g.addColorStop(1, `hsl(${hue} 100% 55% / 0)`);
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    return el;
  };
  const sets = {};
  Object.keys(CONFIG.palettes).forEach((k) => { sets[k] = CONFIG.palettes[k].map((h) => glow(h, 85)); });
  let palette = sets[CONFIG.palette] ? CONFIG.palette : Object.keys(sets)[0], dots = sets[palette];
  const hueBtn = $('#fnHue');
  hueBtn.textContent = `Colour: ${palette}`;
  hueBtn.addEventListener('click', () => {
    const keys = Object.keys(sets);
    palette = keys[(keys.indexOf(palette) + 1) % keys.length]; dots = sets[palette];
    hueBtn.textContent = `Colour: ${palette}`;
  });

  /* Background bursts and flares: own pool, dimmer, kept off the text band */
  const SM = phone() ? 700 : 1800;
  const SX = new Float32Array(SM), SY = new Float32Array(SM), SU = new Float32Array(SM), SV = new Float32Array(SM), SL = new Float32Array(SM), SC = new Uint8Array(SM);
  const queue = [];
  let head = 0, nextBurst = 0, flare = 0, fx = 0, fy = 0;
  function background(c, dt, s) {
    if ((nextBurst -= dt) <= 0) {
      nextBurst = counting ? 0.85 : 1.1 + Math.random() * 0.5;
      const shots = fps < 35 ? 2 : 3 + ((Math.random() * 2) | 0), n = phone() ? 56 : 110;
      for (let k = 0; k < shots; k++) {
        const x = s.w * ((k + 0.2 + Math.random() * 0.6) / shots), y = s.h * (k % 2 ? 0.56 + Math.random() * 0.2 : 0.1 + Math.random() * 0.06);
        queue.push({ wait: k * 0.18, x, y, n, colour: (k + head) % 3, size: k ? 0.45 : 0.7 });
      }
    }
    for (let q = queue.length - 1; q >= 0; q--) {
      const b = queue[q];
      if ((b.wait -= dt) > 0) continue;
      queue.splice(q, 1);
      for (let i = 0; i < b.n; i++, head = (head + 1) % SM) {
        const a = Math.random() * 6.283, v = 30 + Math.random() * 95;
        SX[head] = b.x; SY[head] = b.y; SU[head] = Math.cos(a) * v; SV[head] = Math.sin(a) * v; SL[head] = 1.5; SC[head] = b.colour;
      }
      boom(b.size);
      flare = 1; fx = b.x; fy = b.y;
    }
    if (flare > 0) {
      c.globalAlpha = flare * 0.22;
      c.drawImage(dots[0], fx - 110, fy - 110, 220, 220);
      flare -= dt * 2;
    }
    for (let i = 0; i < SM; i++) {
      if (SL[i] <= 0) continue;
      SL[i] -= dt; SV[i] += 45 * dt; SU[i] *= 1 - dt; SX[i] += SU[i] * dt; SY[i] += SV[i] * dt;
      c.globalAlpha = Math.min(1, Math.max(0, SL[i])) * 0.7;
      c.drawImage(dots[SC[i]], SX[i] - 3, SY[i] - 3, 6, 6);
    }
  }

  /* Optional logo, shown before the names; any failure just skips it */
  let logo = null;
  if (CONFIG.logo) {
    fetch(CONFIG.logo).then((r) => (r.ok ? r.blob() : Promise.reject())).then((blob) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => { logo = img; };
        img.src = reader.result;
      };
      reader.readAsDataURL(blob);
    }).catch(() => {});
  }
  const items = () => (logo ? 1 : 0) + CONFIG.names.length;
  const off = document.createElement('canvas'), o = off.getContext('2d', { willReadFrequently: true });
  let counting = false, age = 0, N = 0, index = -1, cx = 0, cy = 0, run = 0;
  function prepare(s) {
    const isLogo = logo && index === 0, name = isLogo ? '' : CONFIG.names[index - (logo ? 1 : 0)];
    // '\n' starts a new line
    const lines = name.split('\n').map((l) => l.trim()); // trimmed so every line is centred
    o.font = "100px 'Great Vibes', cursive";
    const widest = Math.max(...lines.map((l) => o.measureText(l).width)) || 1;
    const size = 0.8 * Math.min(190, s.w * 0.34, 100 * s.w * 0.9 / widest, s.h * 0.55 / (lines.length * 1.25));
    const gap = size * 1.25;
    off.width = Math.ceil(s.w); off.height = isLogo ? 220 : Math.ceil(gap * lines.length + size * 0.6);
    const mid = off.height / 2;
    o.font = `${size}px 'Great Vibes', cursive`;
    o.textAlign = 'center'; o.textBaseline = 'middle';
    o.fillStyle = '#fff';
    if (isLogo) {
      const k = Math.min(s.w * 0.6 / (logo.width || 200), 180 / (logo.height || 200));
      const w = (logo.width || 200) * k, h = (logo.height || 200) * k;
      o.drawImage(logo, (off.width - w) / 2, mid - h / 2, w, h);
    } else lines.forEach((l, i) => o.fillText(l, off.width / 2, mid + (i - (lines.length - 1) / 2) * gap));
    const data = o.getImageData(0, 0, off.width, off.height).data;
    const solid = (x, y) => data[(y * off.width + x) * 4 + 3] > 100;
    let step = 2, total;
    do {
      step++; total = 0;
      for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) if (solid(x, y)) total++;
    } while (total > MT);
    N = 0;
    for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) {
      if (!solid(x, y)) continue;
      TX[N] = x - off.width / 2; TY[N] = y - mid; TD[N] = Math.random() * 0.5; N++;
    }
    cx = s.w / 2; cy = s.h * 0.42;
    for (let i = 0; i < MAX; i++) {
      const a = Math.random() * 6.283, v = 50 + Math.random() * Math.min(300, s.w * 0.6);
      X[i] = cx; Y[i] = cy; VX[i] = Math.cos(a) * v; VY[i] = Math.sin(a) * v;
    }
    age = 0;
    whoosh(1.5);
  }
  function stopShow() { counting = false; $('#finale').classList.remove('is-show'); run++; index = -1; queue.length = 0; SL.fill(0); flare = 0; count.textContent = ''; start.hidden = false; }
  const show = stage($('#finale'), $('#fnCanvas'), (c, dt, s) => {
    if (index < 0) {
      if (counting) {
        c.globalCompositeOperation = 'lighter';
        background(c, dt, s);
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
      return;
    }
    age += dt;
    c.globalCompositeOperation = 'lighter';
    background(c, dt, s);
    if (age < CONFIG.riseSeconds) {                       // rocket rising with a short tail
      const q = 1 - (1 - age / CONFIG.riseSeconds) ** 2;
      for (let i = 0; i < 8; i++) {
        c.globalAlpha = 1 - i / 8;
        c.drawImage(dots[0], cx - 7, s.h - (s.h - cy) * q + i * 9 - 7, 14, 14);
        // two more rockets close beside the middle one, launched and bursting together
        for (const side of [-1, 1]) c.drawImage(dots[0], cx + side * CONFIG.rocketSpacing - 7, s.h - (s.h - cy - CONFIG.rocketDrop) * q + i * 9 - 7, 14, 14);
      }
    } else {
      c.globalCompositeOperation = 'lighter';
      if (age - dt < CONFIG.riseSeconds) {
        boom(1);
        [-1, 1].forEach((side) => queue.push({ wait: 0, x: cx + side * CONFIG.rocketSpacing, y: cy + CONFIG.rocketDrop, n: phone() ? 56 : 110, colour: side + 1, size: 0.6 }));
      }
      const t = age - CONFIG.riseSeconds, stride = fps < 30 ? 3 : fps < 45 ? 2 : 1;
      const drag = Math.pow(0.96, dt * 60), sparks = Math.max(0, 1 - t / 2.4);
      for (let i = 0; i < MAX && sparks > 0; i += stride) {
        VX[i] *= drag; VY[i] = VY[i] * drag + 55 * dt;
        X[i] += VX[i] * dt; Y[i] += VY[i] * dt;
        c.globalAlpha = sparks * (0.7 + 0.3 * Math.sin(age * 11 + i));
        c.drawImage(dots[i % 3], X[i] - 3, Y[i] - 3, 6, 6);
      }
      // the name: separate sparks that glow up gently, twinkle, then drift down
      const dot = phone() ? 5 : 6, fall = Math.max(0, t - 3.4);
      for (let i = 0; i < N; i += fps < 30 ? 2 : 1) {
        const fade = Math.max(0, Math.min(1, (t - 0.2 - TD[i]) / 0.8, (4.3 - t) / 0.8));
        if (!fade) continue;
        const k = 0.92 + 0.08 * Math.min(1, t / 1.4);
        c.globalAlpha = fade * (0.7 + 0.3 * Math.sin(age * 8 + i * 1.7));
        c.drawImage(dots[i % 7 ? 0 : 2], cx + TX[i] * k - dot / 2, cy + TY[i] * k + fall * fall * (20 + TD[i] * 80) - dot / 2, dot, dot);
      }
      if (t > 4.4) {
        index = (index + 1) % items(); prepare(s); // start again after the last one
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }, stopShow);

  function beat(n) {
    counting = true;
    count.textContent = n;
    count.classList.remove('is-beat'); void count.offsetWidth; count.classList.add('is-beat');
  }
  async function fireworks(me) {
    try { await document.fonts.load("100px 'Great Vibes'"); } catch (e) {}
    if (me !== run) return;
    counting = false; $('#finale').classList.add('is-show'); count.textContent = ''; index = 0; prepare(show);
  }
  start.addEventListener('click', async () => {
    stopShow(); const me = run; start.hidden = true;
    for (let i = CONFIG.previewFrom; i > 0; i--) {
      beat(i); await sleep(1000);
      if (me !== run) return;
    }
    fireworks(me);
  });

  const preview = new URLSearchParams(location.search).has('preview');
  const target = preview ? Date.now() + 12000
    : CONFIG.targetDate ? new Date(CONFIG.targetDate).getTime()
    : new Date(new Date().getFullYear() + 1, 0, 1).getTime();
  let shown = -1;
  const timer = setInterval(async () => {
    if (document.documentElement.classList.contains('is-gated')) return;
    const left = Math.max(0, Math.ceil((target - Date.now()) / 1000));
    if (left === shown) return;
    shown = left;
    const two = (n) => String(n).padStart(2, '0');
    clockEl.textContent = left ? `${Math.floor(left / 86400)}d ${two(Math.floor(left / 3600) % 24)}h ${two(Math.floor(left / 60) % 60)}m ${two(left % 60)}s` : 'Happy New Year!';
    if (left > 10) return;
    if (!show.on) $('a[href="#finale"]').click();
    if (left) { if (index < 0) { start.hidden = true; beat(left); } return; }
    clearInterval(timer);
    await sleep(show.on ? 0 : 1500);
    stopShow(); start.hidden = true; fireworks(run);
  }, 250);
})();