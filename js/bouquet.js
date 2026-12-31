/* Chapter 04 — the bouquet.
   Tapping, clicking or pressing Enter/Space on the bouquet shakes it
   and lets a handful of petals drift down. Nothing else to set up. */
(() => {
  'use strict';

  const bouquet = document.getElementById('bouquetArt');
  const layer = document.getElementById('bouquetPetals');
  if (!bouquet || !layer) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COLORS = ['rose', 'rose', 'rose', 'white', 'blue', 'yellow'];
  let lastShower = 0;

  function petalShower() {
    const now = performance.now();
    if (still.matches || now - lastShower < 240) return;
    lastShower = now;

    // A little wiggle on the stems.
    bouquet.classList.remove('is-shaking');
    void bouquet.offsetWidth;
    bouquet.classList.add('is-shaking');

    const w = bouquet.clientWidth;
    const h = bouquet.clientHeight;
    const count = window.innerWidth < 700 ? 14 : 20;

    for (let i = 0; i < count; i += 1) {
      const petal = document.createElement('i');
      const size = 9 + Math.random() * 11;
      petal.className = `bq-petal bq-petal--${COLORS[(Math.random() * COLORS.length) | 0]}`;
      petal.style.width = `${size.toFixed(1)}px`;
      petal.style.height = `${(size * (1.12 + Math.random() * 0.32)).toFixed(1)}px`;
      // Start inside the flower cluster, a little differently each time.
      petal.style.left = `${(w * (0.5 + (Math.random() - 0.5) * 0.62)).toFixed(1)}px`;
      petal.style.top = `${(h * (0.37 + (Math.random() - 0.5) * 0.3)).toFixed(1)}px`;
      layer.appendChild(petal);

      const drift = (Math.random() - 0.5) * w * 0.95;
      const lift = -(18 + Math.random() * 52);
      const fall = h * (0.34 + Math.random() * 0.34);
      const spin = (Math.random() - 0.5) * 560;
      const sway = drift * 0.18;
      const duration = 1300 + Math.random() * 900;

      const frames = [
        { transform: 'translate(-50%, -50%) rotate(0deg) scale(.35)', opacity: 0, offset: 0 },
        {
          transform: `translate(calc(-50% + ${(drift * 0.22).toFixed(1)}px), calc(-50% + ${lift.toFixed(1)}px)) rotate(${(spin * 0.28).toFixed(1)}deg) scale(1)`,
          opacity: 1,
          offset: 0.18,
        },
        {
          transform: `translate(calc(-50% + ${(drift * 0.62 + sway).toFixed(1)}px), calc(-50% + ${(fall * 0.52).toFixed(1)}px)) rotate(${(spin * 0.72).toFixed(1)}deg) scale(.96)`,
          opacity: 0.95,
          offset: 0.6,
        },
        {
          transform: `translate(calc(-50% + ${drift.toFixed(1)}px), calc(-50% + ${fall.toFixed(1)}px)) rotate(${spin.toFixed(1)}deg) scale(.8)`,
          opacity: 0,
          offset: 1,
        },
      ];

      const done = () => petal.remove();
      if (typeof petal.animate === 'function') {
        const animation = petal.animate(frames, {
          duration,
          delay: Math.random() * 180,
          easing: 'cubic-bezier(.22, .6, .4, 1)',
          fill: 'both',
        });
        if (animation.finished && typeof animation.finished.then === 'function') {
          animation.finished.then(done, done);
        } else {
          window.setTimeout(done, duration + 220);
        }
      } else {
        window.setTimeout(done, 60);
      }
    }
  }

  bouquet.addEventListener('click', petalShower);
  bouquet.addEventListener('animationend', (event) => {
    if (event.animationName === 'bouquetShake') bouquet.classList.remove('is-shaking');
  });
})();
