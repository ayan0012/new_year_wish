/* Background song: put your file at assets/sounds/song.mp3.
   It starts on the first tap; the Music button turns it off and on. */
(() => {
  'use strict';
  const SONG = 'assets/sounds/song.mp3';
  const VOLUME = 0.35; // 0 to 1, kept low so the fireworks stay clear

  const toggle = document.getElementById('soundToggle');
  if (!toggle) return;
  const label = toggle.querySelector('.sound__label');
  const song = new Audio(SONG);
  song.loop = true;
  song.preload = 'auto';
  song.volume = VOLUME;

  let wanted = true; // stays true until she presses the button to mute

  function reflect() {
    const on = !song.paused;
    toggle.classList.toggle('is-playing', on);
    toggle.setAttribute('aria-pressed', String(on));
    toggle.setAttribute('aria-label', on ? 'Mute background music' : 'Play background music');
    if (label) label.textContent = on ? 'Music on' : 'Music';
  }
  const play = () => song.play().catch(() => console.warn(`Song not playing: ${SONG}`));

  function first(event) {
    if (event.target.closest && event.target.closest('#soundToggle')) return;
    if (wanted && song.paused) play();
  }
  window.addEventListener('click', first);
  window.addEventListener('keydown', first);

  toggle.addEventListener('click', () => {
    wanted = song.paused;
    if (wanted) play(); else song.pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) song.pause();
    else if (wanted) play();
  });
  song.addEventListener('play', reflect);
  song.addEventListener('pause', reflect);
  reflect();
})();