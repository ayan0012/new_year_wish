/* Flying lanterns. Edit the words with `lanterns: [...]` in js/config.js. */
(function () {
  var sky = document.querySelector('.sky');
  if (!sky) return;
  var words = (window.LOVE_CONFIG || {}).lanterns ||
    ['love you', 'my person', 'miss you', 'you & me', 'stay close', 'hugs soon', 'my sunshine', 'always you'];
  var small = window.matchMedia('(max-width: 759px)').matches;
  var count = Math.min(words.length, small ? 5 : 8);
  // horizontal spots (%), kept toward the edges so the middle stays readable
  var spots = small ? [3, 77, 12, 68, 40] : [4, 88, 12, 78, 20, 93, 71, 28];

  for (var i = 0; i < count; i++) {
    var el = document.createElement('div');
    el.className = 'lantern';
    el.style.left = spots[i] + '%';
    el.style.setProperty('--time', (24 + (i * 5) % 17) + 's');
    el.style.setProperty('--wait', -(i * 6.5 + 4) + 's');   // already airborne on load
    el.style.setProperty('--rest', (12 + (i * 23) % 70) + 'vh');
    el.style.setProperty('--scale', (0.8 + (i % 3) * 0.14).toFixed(2));
    var body = document.createElement('span');
    body.className = 'lantern__body';
    body.textContent = words[i];
    el.appendChild(body);
    sky.appendChild(el);
  }
})();
