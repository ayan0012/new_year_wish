/* A refresh always starts from the first page. */
history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
window.scrollTo(0, 0);

/* Your own firework sounds. Put the files in assets/sounds/ (names are set in config.js). */
(() => {
  'use strict';
  const cfg = Object.assign(
    { boom: ['assets/sounds/boom.mp3'], launch: ['assets/sounds/launch.mp3'], volume: 0.8 },
    (window.LOVE_CONFIG || {}).sounds
  );
  const Ctor = window.AudioContext || window.webkitAudioContext;
  const ac = Ctor ? new Ctor() : null;
  const bank = { boom: [], launch: [] };
  const live = [];
  let muted = false;
  const BOOM_GAP = 900;     // milliseconds of quiet space between booms: bigger = fewer
  const BOOM_SECONDS = 1.4; // how long each boom rings
  let lastBoom = -Infinity;
  let bus = null;

  if (ac) {
    bus = ac.createDynamicsCompressor(); // stops overlapping bangs from distorting
    bus.threshold.value = -10;
    bus.ratio.value = 12;
    bus.connect(ac.destination);
  }

  // Where the sound really begins, so the bang lands on the burst even if the file starts with silence.
  function onset(buffer) {
    const data = buffer.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < data.length; i += 1) peak = Math.max(peak, Math.abs(data[i]));
    for (let i = 0; i < data.length; i += 1) {
      if (Math.abs(data[i]) > peak * 0.25) return Math.max(0, i / buffer.sampleRate - 0.01);
    }
    return 0;
  }

  function fallback(type, url) { // used when index.html is opened straight from a folder
    const tag = new Audio();
    tag.addEventListener('canplaythrough', () => bank[type].push({ tag }), { once: true });
    tag.src = url;
    tag.load();
  }

  ['boom', 'launch'].forEach((type) => {
    [].concat(cfg[type] || []).forEach((url) => {
      if (!ac || location.protocol === 'file:') { fallback(type, url); return; }
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing'))))
        .then((bytes) => new Promise((ok, no) => ac.decodeAudioData(bytes, ok, no)))
        .then((buffer) => bank[type].push({ buffer, start: onset(buffer) }))
        .catch(() => console.warn(`Sound not loaded: ${url}`));
    });
  });

  function play(type, size) {
    const list = bank[type];
    if (muted || document.hidden || !list.length) return;
    if (type === 'boom') { // bursts that come too close together share one boom
      if (performance.now() - lastBoom < BOOM_GAP) return;
      lastBoom = performance.now();
    }
    const length = type === 'boom' ? BOOM_SECONDS : 4.5;
    const clip = list[(Math.random() * list.length) | 0];
    const volume = Math.min(1, cfg.volume * (size || 1));
    // Every firework gets its sound: when too many are ringing, the oldest one gives way.
    while (live.length >= 10) live.shift()();
    let stop;
    const done = () => { const i = live.indexOf(stop); if (i > -1) live.splice(i, 1); };
    if (clip.buffer) {
      if (ac.state !== 'running') return;
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      const t = ac.currentTime;
      src.buffer = clip.buffer;
      src.playbackRate.value = 0.95 + Math.random() * 0.1;
      gain.gain.setValueAtTime(volume, t);
      gain.gain.setValueAtTime(volume, t + length * 0.6);
      gain.gain.linearRampToValueAtTime(0, t + length);
      src.connect(gain).connect(bus);
      stop = () => {
        gain.gain.cancelScheduledValues(ac.currentTime);
        gain.gain.setTargetAtTime(0, ac.currentTime, 0.04);
        src.stop(ac.currentTime + 0.2);
      };
      src.onended = done;
      src.start(t, clip.start);
      src.stop(t + length);
    } else {
      const audio = clip.tag.cloneNode();
      audio.volume = volume;
      stop = () => audio.pause();
      audio.addEventListener('ended', done);
      audio.play().catch(done);
    }
    live.push(stop);
  }

  function unlock() {
    if (ac && ac.state === 'suspended' && !muted) ac.resume().catch(() => {});
  }
  ['pointerdown', 'touchend', 'keydown'].forEach((t) => addEventListener(t, unlock, { passive: true }));

  const mute = document.getElementById('sfxToggle');
  if (mute) {
    mute.addEventListener('click', () => {
      muted = !muted;
      mute.textContent = muted ? '🔇' : '🔊';
      mute.setAttribute('aria-pressed', String(muted));
      if (muted) live.splice(0).forEach((stop) => stop());
      else unlock();
    });
  }

  // Browsers block sound until the first tap, so the page opens with one.
  let gate = document.getElementById('gate');
  if (!gate) {
    gate = document.createElement('div');
    gate.className = 'gate';
    gate.id = 'gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-label', 'Open your New Year wish');
    gate.innerHTML = '<button type="button" class="btn btn--gold">Open your New Year wish</button>';
    document.body.appendChild(gate);
  }
  document.documentElement.classList.add('is-gated'); // nothing behind runs until she taps
  const enter = gate.querySelector('button');
  enter.focus({ preventScroll: true });
  enter.addEventListener('click', () => {
    unlock();
    gate.remove();
    document.documentElement.classList.remove('is-gated');
    window.dispatchEvent(new Event('gate:open'));
    if (window.Fireworks) window.Fireworks.volley(3);
  });
  window.SFX = { boom: (size) => play('boom', size), launch: (size) => play('launch', size) };
})();