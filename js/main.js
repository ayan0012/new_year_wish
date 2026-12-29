/* ============================================================
   Main — personalisation, stars, reveals, gentle navigation.
   ============================================================ */
(() => {
  'use strict';

  const DEFAULTS = {
    to: 'My Love',
    from: '',
    year: 'auto',
    photo: 'assets/us.jpg',
    photoAlt: 'A favourite photograph of us',
    fallbackPhoto: 'assets/us-placeholder.svg',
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
  if (typeof cfg.photoCaption === 'string' && cfg.photoCaption.trim()) setText('photoCaption', cfg.photoCaption.trim());
  if (typeof cfg.photoNote === 'string' && cfg.photoNote.trim()) setText('photoNote', cfg.photoNote.trim());

  document.title = `Happy New Year, ${to} ✦ A Little Love Note`;
  const metaDescription = $('meta[name="description"]');
  if (metaDescription) {
    metaDescription.setAttribute(
      'content',
      `A New Year wish for ${to}: a little wish, our favourite frame, and a letter from my heart to yours.`
    );
  }

  /* ---------- Our photograph (with a graceful fallback) ---------- */
  const photo = $('#couplePhoto');
  if (photo) {
    const fallback = cfg.fallbackPhoto || DEFAULTS.fallbackPhoto;
    const useFallback = () => {
      if (photo.getAttribute('src') === fallback) return;
      photo.src = fallback;
      photo.alt = 'An illustration of a couple watching New Year fireworks together';
      photo.dataset.fallback = 'true';
    };

    photo.alt = cfg.photoAlt || DEFAULTS.photoAlt;
    photo.addEventListener('error', useFallback);
    if (cfg.photo && photo.getAttribute('src') !== cfg.photo) {
      photo.src = cfg.photo;
    }
    if (photo.complete && photo.naturalWidth === 0) useFallback();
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

  /* ---------- Chapters: reveal, active nav & fireworks mood ---------- */
  const sections = $$('.chapter');
  const navLinks = $$('[data-nav]');

  function setActive(id) {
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
    if (window.Fireworks && typeof window.Fireworks.setChapter === 'function') {
      window.Fireworks.setChapter(id);
    }
  }

  if ('IntersectionObserver' in window) {
    // Reveal each chapter's little pieces the first time they enter the stage.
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
  } else {
    sections.forEach((section) => section.classList.add('is-visible'));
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
        initialTarget.classList.add('is-visible');
        setActive(initialHash);
      };

      jumpToTarget();
      window.addEventListener('load', () => {
        if (!userTookOver) jumpToTarget();
      });
    }
  }

  /* ---------- Reading progress hairline ---------- */
  const progressBar = $('#scrollBar');
  let progressQueued = false;

  function updateProgress() {
    progressQueued = false;
    if (!progressBar) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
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
