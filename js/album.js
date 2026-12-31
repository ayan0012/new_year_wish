/* ============================================================
   Album — a little turnable photo book for Chapter Two.
   • Wide screens: a two-page spread with real 3D page turns.
   • Phones: one page at a time, turned like a book page.
   Pages are built from window.LOVE_CONFIG.album (up to 10 photos):
     cover → photo 1 … photo N → closing page.
   Turn pages with the arrows, by clicking/tapping a page, by
   swiping, or with the ← → keys. Each turn sets off a firework.
   ============================================================ */
(() => {
  'use strict';

  const root = document.getElementById('album');
  if (!root) return;

  const book = document.getElementById('albumBook');
  const stage = document.getElementById('albumStage');
  const prevBtn = root.querySelector('[data-album-prev]');
  const nextBtn = root.querySelector('[data-album-next]');
  const counterEl = root.querySelector('[data-album-counter]');
  const statusEl = root.querySelector('[data-album-status]');
  if (!book || !stage || !prevBtn || !nextBtn || !counterEl) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Wide enough AND tall enough: tablets and desktops get the two-page spread,
  // phones (including landscape phones) get the single-page book.
  const spreadQuery = window.matchMedia('(min-width: 760px) and (min-height: 520px)');

  const MAX_PHOTOS = 10;
  const FALLBACK_PHOTO = 'assets/us-placeholder.svg';
  const BLANK_PHOTO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const TILTS = [-1.1, 0.9, -0.6, 1.2, -0.8, 0.7, -1.3, 0.6, -0.9, 1.1];
  const flipLock = () => (reduceMotion.matches ? 40 : 880);
  const pad = (n) => String(n).padStart(2, '0');

  const clean = (value, fallback) => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
  const esc = (value) =>
    String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  /* ---------- Words (from js/config.js) ---------- */
  const cfg = Object.assign({}, (window.LOVE_CONFIG && window.LOVE_CONFIG.album) || {});
  const words = {
    kicker: clean(cfg.coverKicker, 'Our Album'),
    title: clean(cfg.coverTitle, 'Us'),
    subtitle: clean(cfg.coverSubtitle, 'a little book of favourite days'),
    closingTitle: clean(cfg.closingTitle, '…and the best is yet to come.'),
    closingText: clean(cfg.closingText, 'Every picture with you is my favourite one.'),
  };

  /* ---------- Photos (up to 10) ---------- */
  const photos = (Array.isArray(cfg.photos) ? cfg.photos : [])
    .map((entry) => {
      if (typeof entry === 'string') return { src: entry.trim() };
      if (entry && typeof entry === 'object' && typeof entry.src === 'string') {
        return {
          src: entry.src.trim(),
          caption: clean(entry.caption, ''),
          date: clean(entry.date, ''),
          alt: clean(entry.alt, ''),
        };
      }
      return null;
    })
    .filter((entry) => entry && entry.src)
    .slice(0, MAX_PHOTOS);

  if (!photos.length) {
    photos.push({ src: 'assets/us.jpg', caption: 'us, and my favourite kind of forever.', date: '', alt: 'A favourite photograph of us' });
  }
  const total = photos.length;

  /* ---------- The pages, in reading order ----------
     cover → photo 1 … photo N → ("to be continued" when N is odd) → closing.
     That padding keeps the closing page on the back of the last leaf. */
  const sides = [{ type: 'cover' }];
  photos.forEach((photo, index) => sides.push(Object.assign({ type: 'photo', number: index + 1 }, photo)));
  if (total % 2 === 1) sides.push({ type: 'fin' });
  sides.push({ type: 'closing' });

  const isSpread = () => spreadQuery.matches;

  /* ---------- State ---------- */
  let leaves = [];
  let turned = 0;
  let animating = false;
  let lockTimer = 0;
  let lastSwipeAt = -1000;
  let dragStart = null;
  let celebrateSide = 0; // toggles 0/1 before each call, so the first page turn blooms on the right
  let near = false; // true once the album is close to the screen, so photos may load

  /* ---------- Markup builders ---------- */
  function coverMarkup() {
    return `
      <div class="album-cover">
        <span class="album-cover__frame" aria-hidden="true"></span>
        <span class="album-cover__spine" aria-hidden="true"></span>
        <span class="album-cover__corner album-cover__corner--tl" aria-hidden="true"></span>
        <span class="album-cover__corner album-cover__corner--tr" aria-hidden="true"></span>
        <span class="album-cover__corner album-cover__corner--bl" aria-hidden="true"></span>
        <span class="album-cover__corner album-cover__corner--br" aria-hidden="true"></span>
        <div class="album-cover__body">
          <span class="album-cover__kicker">${esc(words.kicker)}</span>
          <span class="album-cover__mark" aria-hidden="true"><svg><use href="#icon-mark"></use></svg></span>
          <span class="album-cover__title">${esc(words.title)}</span>
          <span class="album-cover__rule" aria-hidden="true"></span>
          <span class="album-cover__sub">${esc(words.subtitle)}</span>
        </div>
        <span class="album-cover__hint" aria-hidden="true"><i></i>open our album</span>
      </div>`;
  }

  function photoMarkup(side) {
    const num = side.number;
    const tilt = TILTS[(num - 1) % TILTS.length];
    const alt = side.alt || (side.caption ? `A photo from our album: ${side.caption}` : `Photo ${num} from our album`);
    const date = side.date ? `<span class="album-photo__date">${esc(side.date)}</span>` : '';
    const caption = side.caption ? `<figcaption class="album-photo__caption">${esc(side.caption)}</figcaption>` : '';
    return `
      <div class="album__page album__page--photo">
        <span class="album__watermark" aria-hidden="true"><svg><use href="#icon-heart"></use></svg></span>
        <figure class="album-photo" style="--tilt: ${tilt}deg;">
          <div class="album-photo__print">
            <div class="album-photo__frame">
              <img src="${BLANK_PHOTO}" data-src="${esc(side.src)}" alt="${esc(alt)}" loading="lazy" decoding="async" draggable="false" data-album-img>
              <span class="album-photo__sheen" aria-hidden="true"></span>
            </div>
            <div class="album-photo__text">${date}${caption}</div>
          </div>
          <span class="album-photo__heart" aria-hidden="true"><svg><use href="#icon-heart"></use></svg></span>
        </figure>
        <span class="album__folio" aria-hidden="true">${pad(num)}</span>
      </div>`;
  }

  function finMarkup() {
    return `
      <div class="album__page album__page--fin">
        <span class="album__watermark" aria-hidden="true"><svg><use href="#icon-heart"></use></svg></span>
        <span class="album-fin__sparkle" aria-hidden="true"><svg><use href="#icon-sparkle"></use></svg></span>
        <p class="album-fin__title">to be continued…</p>
        <span class="album-fin__rule" aria-hidden="true"></span>
        <p class="album-fin__text">so many more pages to fill with you.</p>
      </div>`;
  }

  function closingMarkup() {
    return `
      <div class="album__page album__page--closing">
        <span class="album__watermark" aria-hidden="true"><svg><use href="#icon-mark"></use></svg></span>
        <span class="album-closing__seal" aria-hidden="true"><svg><use href="#icon-heart"></use></svg></span>
        <p class="album-closing__title">${esc(words.closingTitle)}</p>
        <span class="album-closing__rule" aria-hidden="true"></span>
        <p class="album-closing__text">${esc(words.closingText)}</p>
        <p class="album-closing__sign">always, us <svg aria-hidden="true"><use href="#icon-heart"></use></svg></p>
      </div>`;
  }

  function sideMarkup(side) {
    if (side.type === 'cover') return coverMarkup();
    if (side.type === 'photo') return photoMarkup(side);
    if (side.type === 'fin') return finMarkup();
    return closingMarkup();
  }

  function faceMarkup(sideIndex, face, extraClass) {
    const side = sides[sideIndex];
    const cover = side.type === 'cover' ? ' album__face--cover' : '';
    const plain = extraClass ? ` ${extraClass}` : '';
    return `<div class="album__face album__face--${face}${cover}${plain}" data-side="${sideIndex}">${sideMarkup(side)}</div>`;
  }

  function leafMarkup(frontIndex, backIndex) {
    const hasBack = backIndex !== null && backIndex !== undefined && sides[backIndex];
    const back = hasBack ? faceMarkup(backIndex, 'back') : '';
    return (
      `<div class="album__leaf" data-leaf data-front="${frontIndex}" data-back="${hasBack ? backIndex : ''}">` +
      faceMarkup(frontIndex, 'front') +
      back +
      '</div>'
    );
  }

  function baseMarkup() {
    return `
      <div class="album__base" aria-hidden="true">
        <div class="album__base-half album__base-half--left">
          <div class="album-inner album-inner--front">
            <span class="album-inner__ribbon"></span>
            <p class="album-inner__quote">every page is you</p>
          </div>
        </div>
        <div class="album__base-half album__base-half--right">
          <div class="album-inner album-inner--back">
            <span class="album-inner__mark"><svg><use href="#icon-mark"></use></svg></span>
            <span class="album-inner__fin">dhruva & taraaa</span>
            <span class="album-inner__small">made with love</span>
          </div>
        </div>
      </div>`;
  }

  /* ---------- Build the book for the current screen size ---------- */
  function build() {
    const spread = isSpread();
    root.dataset.mode = spread ? 'spread' : 'single';

    const parts = [baseMarkup()];
    if (spread) {
      for (let i = 0; i < sides.length; i += 2) parts.push(leafMarkup(i, i + 1));
    } else {
      sides.forEach((side, i) => parts.push(leafMarkup(i, null)));
    }
    book.innerHTML = parts.join('');

    leaves = Array.from(book.querySelectorAll('.album__leaf')).map((el) => ({
      el,
      front: Number(el.dataset.front),
      back: el.dataset.back === '' ? null : Number(el.dataset.back),
    }));
  }

  /* ---------- Lazy photo loading ----------
     Photos start as a blank pixel and are only fetched/decoded once the album
     is near the screen — plus a couple of pages ahead, so turns stay smooth. */
  function loadPhoto(img) {
    const src = img.dataset.src;
    if (!src) return;
    delete img.dataset.src;
    img.addEventListener('error', () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = 'true';
      img.src = FALLBACK_PHOTO;
    }, { once: true });
    img.src = src;
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  }

  function preparePhoto(sideIndex) {
    const side = sides[sideIndex];
    if (!side || side.type !== 'photo') return;
    const face = book.querySelector(`.album__face[data-side="${sideIndex}"]`);
    const img = face && face.querySelector('img[data-src]');
    if (img) loadPhoto(img);
  }

  function warmPhotos() {
    if (!near) return;
    const visible = visibleSides();
    const first = Math.max(0, ...visible);
    [...visible, first + 1, first + 2, first + 3].forEach(preparePhoto);
  }

  function startLoadingPhotos() {
    if (near) return;
    near = true;
    warmPhotos();
  }

  const albumChapter = root.closest('.chapter') || root;
  function watchAlbum() {
    if (!('IntersectionObserver' in window)) {
      startLoadingPhotos();
      return;
    }
    const watcher = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher.disconnect();
      startLoadingPhotos();
    }, { rootMargin: '500px 0px' });
    watcher.observe(albumChapter);
  }
  // Wait for the entry gate so the first screen loads without photo traffic.
  if (document.documentElement.classList.contains('is-gated')) {
    window.addEventListener('gate:open', watchAlbum, { once: true });
  } else {
    watchAlbum();
  }

  /* ---------- What is on show right now? ---------- */
  function visibleSides() {
    if (!leaves.length) return [];
    if (isSpread()) {
      if (turned === 0) return [leaves[0].front];
      const left = leaves[turned - 1] ? leaves[turned - 1].back : null;
      const right = leaves[turned] ? leaves[turned].front : null;
      return [left, right].filter((index) => index !== null && index !== undefined);
    }
    return leaves[turned] ? [leaves[turned].front] : [];
  }

  function describeVisible() {
    if (turned === 0) {
      return { label: 'Our album', status: 'Our photo album is closed. Press "Open our album" to begin.' };
    }
    const visible = visibleSides().map((index) => sides[index]).filter(Boolean);
    const numbers = visible.filter((side) => side.type === 'photo').map((side) => side.number);

    if (!numbers.length) {
      if (visible.some((side) => side.type === 'closing')) {
        return { label: 'The End', status: 'The closing page of our album.' };
      }
      return { label: '· · ·', status: 'A little pause between photos.' };
    }

    if (numbers.length > 1) {
      return {
        label: `${pad(numbers[0])} – ${pad(numbers[1])} / ${pad(total)}`,
        status: `Photos ${numbers[0]} and ${numbers[1]} of ${total}.`,
      };
    }
    return { label: `${pad(numbers[0])} / ${pad(total)}`, status: `Photo ${numbers[0]} of ${total}.` };
  }

  function maxTurned() {
    return isSpread() ? leaves.length : Math.max(0, leaves.length - 1);
  }

  function updateChrome() {
    const max = maxTurned();
    prevBtn.disabled = turned <= 0;
    nextBtn.disabled = turned >= max;
    nextBtn.setAttribute('aria-label', turned === 0 ? 'Open our album' : 'Next page');
    prevBtn.setAttribute('aria-label', 'Previous page');

    const info = describeVisible();
    counterEl.textContent = info.label;
    if (statusEl) statusEl.textContent = info.status;
  }

  function updateFaces() {
    const visible = visibleSides();
    leaves.forEach((leaf) => {
      leaf.el.querySelectorAll('.album__face').forEach((face) => {
        const show = visible.includes(Number(face.dataset.side));
        if (show) face.removeAttribute('aria-hidden');
        else face.setAttribute('aria-hidden', 'true');
        face.inert = !show;
      });
    });
  }

  function applyState(options) {
    const opts = options || {};
    const flipping = typeof opts.flipping === 'number' ? opts.flipping : -1;
    const closed = turned === 0;

    root.classList.toggle('is-closed', closed);
    root.classList.toggle('is-open', !closed);

    leaves.forEach((leaf, i) => {
      const flipped = i < turned;
      leaf.el.classList.toggle('is-flipped', flipped);
      leaf.el.classList.toggle('is-flipping', i === flipping);
      // Flipped leaves stack 0 → n on the left, unflipped ones n → 0 on the right;
      // the leaf in motion rides on top of everything.
      const z = i === flipping ? leaves.length * 3 + 10 : flipped ? i + 1 : leaves.length * 2 - i;
      leaf.el.style.zIndex = String(z);
    });

    updateChrome();
    updateFaces();
    warmPhotos();
  }

  /* ---------- Turning pages ---------- */
  function celebrate() {
    if (reduceMotion.matches) return;
    const fireworks = window.Fireworks;
    if (!fireworks || typeof fireworks.celebrate !== 'function') return;
    if (document.body.dataset.chapter !== 'moment') return;
    celebrateSide = 1 - celebrateSide;
    fireworks.celebrate(celebrateSide);
  }

  function go(target) {
    if (animating) return;
    const max = maxTurned();
    const nextTurned = Math.max(0, Math.min(max, target));
    if (nextTurned === turned) return;

    const direction = nextTurned > turned ? 'next' : 'prev';
    const flipping = direction === 'next' ? turned : nextTurned;
    const opened = turned === 0 && nextTurned > 0;

    turned = nextTurned;
    animating = true;
    applyState({ flipping });
    celebrate(opened);

    window.clearTimeout(lockTimer);
    lockTimer = window.setTimeout(() => {
      animating = false;
      applyState();
    }, flipLock());
  }

  function next() {
    go(turned + 1);
  }

  function prev() {
    go(turned - 1);
  }

  /* ---------- Buttons ---------- */
  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);

  /* ---------- Click / tap the pages ---------- */
  stage.addEventListener('click', (event) => {
    if (performance.now() - lastSwipeAt < 400) return;
    if (event.target instanceof Element && event.target.closest('a, button')) return;

    const rect = book.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left - 12 &&
      event.clientX <= rect.right + 12 &&
      event.clientY >= rect.top - 12 &&
      event.clientY <= rect.bottom + 12;
    if (!inside) return;

    if (turned === 0) {
      next();
      return;
    }
    if (isSpread()) {
      const middle = rect.left + rect.width / 2;
      if (event.clientX >= middle) next();
      else prev();
    } else if (event.clientX < rect.left + rect.width * 0.26) {
      prev();
    } else {
      next();
    }
  });

  /* ---------- Swipe / drag to turn ---------- */
  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('a, button')) return;
    dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  stage.addEventListener('pointermove', (event) => {
    if (!dragStart || dragStart.id !== event.pointerId) return;
    const dx = event.clientX - dragStart.x;
    const dy = event.clientY - dragStart.y;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

    dragStart = null;
    lastSwipeAt = performance.now();
    book.classList.add('is-swiping');
    window.setTimeout(() => book.classList.remove('is-swiping'), 260);
    if (dx < 0) next();
    else prev();
  });

  const endDrag = (event) => {
    if (dragStart && dragStart.id === event.pointerId) dragStart = null;
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave', endDrag);

  /* ---------- Keyboard (← → while the album has focus) ---------- */
  root.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      prev();
    } else if (event.key === 'Home') {
      event.preventDefault();
      go(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      go(maxTurned());
    }
  });

  /* ---------- Keep the story going when the layout switches ---------- */
  function focusSideIndex(wasSpread) {
    if (wasSpread) {
      if (turned === 0) return 0;
      const left = leaves[turned - 1] ? leaves[turned - 1].back : null;
      if (left !== null && left !== undefined) return left;
      return sides.length - 1;
    }
    const leaf = leaves[Math.min(turned, leaves.length - 1)];
    return leaf ? leaf.front : 0;
  }

  function rebuild() {
    window.clearTimeout(lockTimer);
    animating = false;
    // `leaves` still belong to the old layout here, so read the old mode from the
    // root (the media query has already flipped to the new one).
    const wasSpread = root.dataset.mode === 'spread';
    const focus = leaves.length ? focusSideIndex(wasSpread) : 0;

    build();

    if (isSpread()) turned = focus <= 0 ? 0 : Math.min(leaves.length, Math.ceil(focus / 2));
    else turned = Math.min(Math.max(0, focus), Math.max(0, leaves.length - 1));

    applyState();
  }

  const onLayoutChange = () => {
    rebuild();
  };
  if (typeof spreadQuery.addEventListener === 'function') spreadQuery.addEventListener('change', onLayoutChange);
  else if (typeof spreadQuery.addListener === 'function') spreadQuery.addListener(onLayoutChange);

  /* ---------- Go! ---------- */
  rebuild();
})();
