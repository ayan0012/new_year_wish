/* Chapter Three: the letter waits in an envelope until she opens it. */
(() => {
  'use strict';
  const slot = document.getElementById('letterSlot');
  if (!slot) return;
  const open = document.getElementById('letterOpen');
  const close = document.getElementById('letterClose');
  const letter = slot.querySelector('.letter');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;

  open.addEventListener('click', () => {
    open.disabled = true;
    slot.classList.add('is-opening');
    slot.querySelector('.env').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' });
    timer = setTimeout(() => {
      slot.classList.add('is-open');
      letter.tabIndex = -1;
      letter.focus({ preventScroll: true });
      slot.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
      if (window.Fireworks) window.Fireworks.volley(2);
    }, still.matches ? 0 : 1900);
  });

  close.addEventListener('click', () => {
    clearTimeout(timer);
    slot.classList.remove('is-open', 'is-opening');
    open.disabled = false;
    open.focus({ preventScroll: true });
    slot.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' });
  });
})();
