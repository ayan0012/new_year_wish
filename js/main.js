/* ============================================================
   Main — personalisation, stars, reveals, gentle navigation.
   ============================================================ */
(() => {
  'use strict';

  const DEFAULTS = {
    to: 'My Love',
    from: '',
    year: 'auto',
  };
  const cfg = Object.assign({}, DEFAULTS, window.LOVE_CONFIG || {});
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Year: automatically the upcoming New Year ---------- */
  let year = cfg.year;
  if (year === 'auto' || year === undefined || year === null || year === '') {
    const today = new Date();
    // January still belongs to the New Year we're celebrating; from February on, look ahead.
    year = today.getMonth() === 0 ? today.getFullYear() : today.getFullYear() + 1;
  }
  year = String(year);

  /* ---------- Names & words ---------- */
  const to = String(cfg.to || DEFAULTS.to).trim() || DEFAULTS.to;
  const from = String(cfg.from || '').trim();

  const setText = (key, value) => {
    $$(`[data-bind="${key}"]`).forEach((element) => {
      element.textContent = value;
    });
  };

  setText('to', to);
  setText('eyebrow', `For ${to} · A New Year Wish`);
  setText('year', year);
  setText('footer', `Happy New Year ${year}`);
  setText('fromName', from || 'with all my heart');
  setText('letterDate', cfg.letterDate || `January 1, ${year}`);

  let salutation = cfg.salutation;
  if (!salutation) {
    salutation = to.toLowerCase() === 'my love' ? 'My dearest love,' : `My dearest ${to},`;
  }
  setText('salutation', salutation);

  // Optional wording overrides from config.js
  if (typeof cfg.heroMessage === 'string' && cfg.heroMessage.trim()) setText('heroMessage', cfg.heroMessage.trim());
  if (typeof cfg.photoNote === 'string' && cfg.photoNote.trim()) setText('photoNote', cfg.photoNote.trim());

  document.title = `Happy New Year, ${to} ✦ A Little Love Note`;
  const metaDescription = $('meta[name="description"]');
  if (metaDescription) {
    metaDescription.setAttribute(
      'content',
      `A New Year wish for ${to}: a little wish, a turnable album of our favourite photos, a letter from my heart to yours, and a bouquet of flowers.`
    );
  }

  /* ---------- "Happy" rises letter by letter ---------- */
  const happyWord = $('.hero__happy');
  if (happyWord) {
    const letters = Array.from(happyWord.textContent.trim());
    const fragment = document.createDocumentFragment();
    happyWord.setAttribute('aria-label', letters.join(''));
    letters.forEach((letter, index) => {
      const span = document.createElement('span');
      span.className = 'hero__ch';
      span.style.setProperty('--i', index);
      span.setAttribute('aria-hidden', 'true');
      span.textContent = letter === ' ' ? '\u00A0' : letter;
      fragment.appendChild(span);
    });
    happyWord.textContent = '';
    happyWord.appendChild(fragment);
  }

  /* ---------- A sky full of stars ---------- */
  const starField = $('#stars');
  if (starField) {
    const width = window.innerWidth;
    const count = width < 640 ? 54 : width < 1100 ? 80 : 112;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const star = document.createElement('span');
      const bright = Math.random() < 0.14;
      const size = bright ? 2 + Math.random() * 1.6 : 0.8 + Math.random() * 1.3;
      const warm = Math.random() < 0.24;
      const tint = warm ? (Math.random() < 0.5 ? '#ffd9a0' : '#ffc9d4') : '#ffffff';

      star.className = 'star';
      star.style.setProperty('--x', `${(Math.random() * 100).toFixed(2)}%`);
      star.style.setProperty('--y', `${(Math.random() * 100).toFixed(2)}%`);
      star.style.setProperty('--s', `${size.toFixed(2)}px`);
      star.style.setProperty('--o', (0.26 + Math.random() * 0.66).toFixed(2));
      star.style.setProperty('--dur', `${(2.8 + Math.random() * 4.4).toFixed(2)}s`);
      star.style.setProperty('--delay', `${(-Math.random() * 6).toFixed(2)}s`);
      star.style.setProperty('--c', tint);
      fragment.appendChild(star);
    }
    starField.appendChild(fragment);
  }

  /* ---------- Shooting stars & slowly rising golden motes ---------- */
  const shootingLayer = $('#shootingStars');
  if (shootingLayer) {
    const count = window.innerWidth < 700 ? 2 : 3;
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement('span');
      star.className = 'shooting-star';
      star.style.setProperty('--x', `${(16 + Math.random() * 66).toFixed(1)}vw`);
      star.style.setProperty('--y', `${(4 + Math.random() * 24).toFixed(1)}vh`);
      star.style.setProperty('--dx', `-${(26 + Math.random() * 22).toFixed(1)}vw`);
      star.style.setProperty('--dy', `${(12 + Math.random() * 11).toFixed(1)}vw`);
      star.style.setProperty('--dur', `${(9 + Math.random() * 6).toFixed(1)}s`);
      star.style.setProperty('--delay', `${(i * (3.4 + Math.random() * 2.2) + Math.random() * 2).toFixed(2)}s`);
      shootingLayer.appendChild(star);
    }
  }

  const moteLayer = $('#motes');
  if (moteLayer) {
    const count = window.innerWidth < 700 ? 9 : 16;
    for (let i = 0; i < count; i += 1) {
      const mote = document.createElement('span');
      mote.className = 'mote';
      mote.style.setProperty('--x', `${(Math.random() * 100).toFixed(1)}%`);
      mote.style.setProperty('--s', `${(1.6 + Math.random() * 3).toFixed(1)}px`);
      mote.style.setProperty('--o', (0.24 + Math.random() * 0.42).toFixed(2));
      mote.style.setProperty('--drift', `${(-36 + Math.random() * 72).toFixed(0)}px`);
      mote.style.setProperty('--dur', `${(16 + Math.random() * 16).toFixed(1)}s`);
      mote.style.setProperty('--delay', `${(-Math.random() * 28).toFixed(1)}s`);
      mote.style.setProperty('--c', Math.random() < 0.3 ? '#ffc2d0' : '#ffdca4');
      moteLayer.appendChild(mote);
    }
  }

  /* ---------- Gentle parallax as the pointer moves (desktop) ---------- */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (finePointer.matches) {
    let px = 0;
    let py = 0;
    let queued = false;
    const applyParallax = () => {
      queued = false;
      const style = document.documentElement.style;
      style.setProperty('--mx', px.toFixed(3));
      style.setProperty('--my', py.toFixed(3));
    };
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch' || reduceMotion.matches) return;
        px = (event.clientX / window.innerWidth - 0.5) * 2;
        py = (event.clientY / window.innerHeight - 0.5) * 2;
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(applyParallax);
      },
      { passive: true }
    );
  }

  /* ---------- Chapters: reveal, active nav & fireworks mood ---------- */
  const sections = $$('.chapter');
  const navLinks = $$('[data-nav]');

  let lastActive = '';

  function setActive(id) {
    const previous = lastActive;
    lastActive = id;
    document.body.dataset.chapter = id;
    sections.forEach((section) => {
      section.classList.toggle('is-current', section.id === id);
    });
    navLinks.forEach((link) => {
      const isActive = link.dataset.nav === id;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    const fireworks = window.Fireworks;
    if (fireworks && typeof fireworks.setChapter === 'function') {
      fireworks.setChapter(id);
    }
    // Arriving at the letter deserves a quiet little send-off in the sky.
    if (previous && previous !== id && id === 'letter' && fireworks && typeof fireworks.volley === 'function' && !reduceMotion.matches) {
      fireworks.volley(2);
    }
  }

  const isGated = () => document.documentElement.classList.contains('is-gated');

  // Reveal each chapter's little pieces the first time they enter the stage.
  // Wait for the entry gate so nothing animates behind "Open your New Year wish".
  function startReveals() {
    if (!('IntersectionObserver' in window)) {
      sections.forEach((section) => section.classList.add('is-visible'));
      return;
    }
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -5% 0px' }
    );
    sections.forEach((section) => revealObserver.observe(section));
  }

  if (isGated()) window.addEventListener('gate:open', startReveals, { once: true });
  else startReveals();

  if ('IntersectionObserver' in window) {
    // Pause decorative CSS animations in chapters that are off screen.
    const idleObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => entry.target.classList.toggle('is-idle', !entry.isIntersecting));
      },
      { rootMargin: '120px 0px' }
    );
    sections.forEach((section) => idleObserver.observe(section));

    // Whichever chapter is crossing the middle of the screen is the "current" one.
    const activeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: 0 }
    );
    sections.forEach((section) => activeObserver.observe(section));
  }

  /* ---------- Smooth, accessible chapter jumps ---------- */
  function scrollToChapter(target) {
    if (!target) return;
    target.scrollIntoView({
      behavior: reduceMotion.matches ? 'auto' : 'smooth',
      block: 'start',
    });
    if (target.id) {
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', `#${target.id}`);
      }
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      setActive(target.id);
    }
  }

  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;

    const id = link.getAttribute('href').slice(1);
    if (!id) return;

    const target = document.getElementById(id);
    if (!target) return;

    event.preventDefault();
    scrollToChapter(target);

    // A celebratory volley for the "turn the page" and "read it again" buttons.
    const fireworks = window.Fireworks;
    if (fireworks && typeof fireworks.volley === 'function' && !reduceMotion.matches) {
      if (link.closest('.hero__actions')) fireworks.volley(2);
      else if (link.closest('.site-footer')) fireworks.volley(4);
    }
  });

  // If someone opens a link like yoursite.com/#letter, land on the right chapter
  // straight away — instantly, without a long smooth scroll, and once more when
  // everything has finished loading in case the layout shifted by a few pixels.
  let initialHash = window.location.hash.slice(1);
  try {
    initialHash = decodeURIComponent(initialHash);
  } catch (error) {
    /* keep the raw hash */
  }
  if (initialHash) {
    const initialTarget = document.getElementById(initialHash);
    if (initialTarget) {
      let userTookOver = false;
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) => {
        window.addEventListener(type, () => { userTookOver = true; }, { passive: true, once: true });
      });

      const jumpToTarget = () => {
        const root = document.documentElement;
        const previousBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, Math.max(0, Math.round(initialTarget.getBoundingClientRect().top + window.scrollY)));
        root.style.scrollBehavior = previousBehavior;
        if (!isGated()) initialTarget.classList.add('is-visible');
        setActive(initialHash);
      };

      jumpToTarget();
      window.addEventListener('load', () => {
        if (!userTookOver) jumpToTarget();
      });
    }
  }

  /* ---------- Reading progress hairline & frosted header ---------- */
  const progressBar = $('#scrollBar');
  const siteHeader = $('.site-header');
  let progressQueued = false;

  function updateProgress() {
    progressQueued = false;
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
    if (!progressBar) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.width = '100%';
    progressBar.style.transformOrigin = 'left';
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (progressQueued) return;
      progressQueued = true;
      window.requestAnimationFrame(updateProgress);
    },
    { passive: true }
  );
  window.addEventListener('resize', updateProgress, { passive: true });
  window.addEventListener('load', updateProgress);
  updateProgress();
})();
