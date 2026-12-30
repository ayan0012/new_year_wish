/* ============================================================
   A tiny music box, composed in code.
   A soft, slow waltz in D major — no audio files needed.
   Music is "armed" by default and begins on your first tap or click
   (browsers never allow sound before a gesture). The pill in the
   corner switches it on or off, and remembers your choice.
   ============================================================ */
(() => {
  'use strict';

  const toggle = document.getElementById('soundToggle');
  if (!toggle) return;

  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) {
    toggle.hidden = true;
    return;
  }

  const label = toggle.querySelector('.sound__label');
  const STORAGE_KEY = 'new-year-love-note-sound';

  const BEAT = 0.72; // seconds
  const BAR_DUR = BEAT * 3; // gentle 3/4 time
  const NOTE_STEP = BAR_DUR / 6; // six music-box notes per bar

  // D major daydream: D · Bm · G · A · D · F#m · G · A
  const BARS = [
    { bass: 50, arp: [62, 66, 69, 74, 69, 66] },
    { bass: 47, arp: [59, 62, 66, 71, 66, 62] },
    { bass: 43, arp: [55, 62, 67, 71, 67, 62] },
    { bass: 45, arp: [57, 61, 64, 69, 64, 61] },
    { bass: 50, arp: [62, 66, 69, 74, 69, 66] },
    { bass: 42, arp: [54, 61, 66, 69, 66, 61] },
    { bass: 43, arp: [55, 62, 67, 74, 67, 62] },
    { bass: 45, arp: [57, 61, 64, 69, 64, 61] },
  ];
  const VELOCITY = [0.105, 0.062, 0.082, 0.115, 0.072, 0.058];
  const PANS = [-0.24, 0.16, -0.06, 0.24, -0.18, 0.1];

  let ctx = null;
  let master = null;
  let session = null; // { gain, bus, send } — a fresh graph per play session
  let timer = null;
  let stopTimer = null;
  let playing = false;
  let barIndex = 0;
  let nextBarTime = 0;
  let armed = true;
  let armPointer = null;
  let armKey = null;

  try {
    armed = window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch (error) {
    armed = true;
  }

  const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const rand = (min, max) => min + Math.random() * (max - min);

  function saveChoice(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch (error) {
      /* private browsing — no problem, the music still plays */
    }
  }

  /* ---------- Audio graph ---------- */
  function ensureContext() {
    if (ctx) return;
    ctx = new AudioCtor();

    master = ctx.createGain();
    master.gain.value = 0.9 * (window.MUSIC_LEVEL ?? 1);

    const softener = ctx.createDynamicsCompressor();
    softener.threshold.value = -18;
    softener.knee.value = 20;
    softener.ratio.value = 3;
    softener.attack.value = 0.012;
    softener.release.value = 0.35;

    master.connect(softener);
    softener.connect(ctx.destination);
  }

  function createSession() {
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(master);

    const bus = ctx.createGain();
    bus.gain.value = 0.92;
    bus.connect(gain);

    // A warm little echo makes the music box feel like it's in a big, empty room.
    const send = ctx.createGain();
    send.gain.value = 0.26;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.41;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const echoTone = ctx.createBiquadFilter();
    echoTone.type = 'lowpass';
    echoTone.frequency.value = 2100;

    send.connect(delay);
    delay.connect(echoTone);
    echoTone.connect(feedback);
    feedback.connect(delay);
    echoTone.connect(gain);

    return { gain, bus, send };
  }

  function disconnectSession(target) {
    if (!target) return;
    try {
      target.gain.disconnect();
      target.bus.disconnect();
      target.send.disconnect();
    } catch (error) {
      /* already gone */
    }
  }

  /* ---------- Instruments ---------- */
  function playNote(midi, time, level, pan) {
    if (!session) return;
    const freq = midiToFreq(midi);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(level, time + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 2.7);

    let output = env;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      env.connect(panner);
      output = panner;
    }
    output.connect(session.bus);
    output.connect(session.send);

    // Music-box tine: a pure bell-like sine plus a quiet, bright overtone.
    const fundamental = ctx.createOscillator();
    fundamental.type = 'sine';
    fundamental.frequency.value = freq;
    fundamental.connect(env);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.value = freq * 2.002;
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.16, time);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, time + 1.35);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);

    fundamental.start(time);
    overtone.start(time);
    fundamental.stop(time + 2.85);
    overtone.stop(time + 1.45);
  }

  function playPad(midi, time, level) {
    if (!session) return;
    const freq = midiToFreq(midi);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 560;
    filter.Q.value = 0.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(level, time + 0.9);
    env.gain.setValueAtTime(level, time + BAR_DUR + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, time + BAR_DUR + 2.1);

    filter.connect(env);
    env.connect(session.bus);

    const voices = [
      { type: 'sine', mult: 1, detune: -4, gain: 0.72 },
      { type: 'triangle', mult: 2, detune: 5, gain: 0.16 },
      { type: 'sine', mult: 1, detune: 7, gain: 0.4 },
    ];

    voices.forEach((voice) => {
      const osc = ctx.createOscillator();
      osc.type = voice.type;
      osc.frequency.value = freq * voice.mult;
      osc.detune.value = voice.detune;
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = voice.gain;
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(time);
      osc.stop(time + BAR_DUR + 2.2);
    });
  }

  function scheduleBar(index, time) {
    const bar = BARS[index % BARS.length];
    playPad(bar.bass, time, 0.058);
    playPad(bar.bass + 12, time, 0.022);

    bar.arp.forEach((midi, step) => {
      const noteTime = time + step * NOTE_STEP + (step === 0 ? 0 : rand(-0.008, 0.008));
      const lift = step === 0 || step === 3 ? 1.08 : 1;
      playNote(midi, noteTime, VELOCITY[step] * lift, PANS[step]);
    });
  }

  function tick() {
    if (!playing || !ctx || !session) return;
    if (ctx.state === 'suspended') return;
    while (nextBarTime < ctx.currentTime + 0.7) {
      scheduleBar(barIndex, nextBarTime);
      barIndex += 1;
      nextBarTime += BAR_DUR;
    }
  }

  /* ---------- Start / stop ---------- */
  function start() {
    if (playing) return;
    ensureContext();

    if (stopTimer) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }

    // Make sure any previous, fading session is fully gone.
    if (session) {
      session.gain.gain.cancelScheduledValues(ctx.currentTime);
      session.gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      disconnectSession(session);
      session = null;
    }

    playing = true;
    armed = true;
    saveChoice('on');
    disarmFirstGesture();

    if (ctx.state === 'suspended') {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }

    session = createSession();
    const now = ctx.currentTime;
    session.gain.gain.setValueAtTime(0.0001, now);
    session.gain.gain.linearRampToValueAtTime(0.82, now + 1.8);

    barIndex = 0;
    nextBarTime = now + 0.16;
    tick();
    clearInterval(timer);
    timer = window.setInterval(tick, 160);
    reflect();
  }

  function stop() {
    if (!playing) return;
    playing = false;
    armed = false;
    saveChoice('off');
    clearInterval(timer);
    timer = null;

    const ending = session;
    session = null;

    if (ending && ctx) {
      const now = ctx.currentTime;
      ending.gain.gain.cancelScheduledValues(now);
      ending.gain.gain.setValueAtTime(Math.max(0.0001, ending.gain.gain.value), now);
      ending.gain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      stopTimer = window.setTimeout(() => {
        stopTimer = null;
        disconnectSession(ending);
        if (!playing && ctx && ctx.state === 'running') {
          ctx.suspend().catch(() => {});
        }
      }, 560);
    }
    reflect();
  }

  function reflect() {
    toggle.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.setAttribute('aria-label', playing ? 'Mute background music' : 'Play background music');
    if (label) label.textContent = playing ? 'Music on' : 'Music';
  }

  /* ---------- First-gesture autoplay (respectful & easy to mute) ---------- */
  function onFirstPointer(event) {
    const target = event.target;
    if (target instanceof Element && target.closest('#soundToggle')) return;
    disarmFirstGesture();
    if (armed && !playing) start();
  }

  function onFirstKey(event) {
    const target = event.target;
    if (target instanceof Element && target.closest('#soundToggle')) return;
    disarmFirstGesture();
    if (armed && !playing) start();
  }

  function disarmFirstGesture() {
    if (armPointer) {
      window.removeEventListener('pointerdown', armPointer);
      armPointer = null;
    }
    if (armKey) {
      window.removeEventListener('keydown', armKey);
      armKey = null;
    }
  }

  armPointer = onFirstPointer;
  armKey = onFirstKey;
  window.addEventListener('pointerdown', armPointer, { passive: true });
  window.addEventListener('keydown', armKey);

  toggle.addEventListener('click', () => {
    if (playing) stop();
    else start();
  });

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (playing) {
      ctx.resume().then(() => {
        // Pick the waltz up gently where the browser left off.
        if (playing && ctx.currentTime > nextBarTime + BAR_DUR) {
          nextBarTime = ctx.currentTime + 0.12;
        }
      }).catch(() => {});
    }
  });

  reflect();
})();
