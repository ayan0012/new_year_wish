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

  function addLantern(text) {
    var el = document.createElement('div');
    el.className = 'lantern';
    var body = document.createElement('span');
    body.className = 'lantern__body';
    body.textContent = text;
    el.appendChild(body);
    sky.appendChild(el);
    return el;
  }

  for (var i = 0; i < count; i++) {
    var el = addLantern(words[i]);
    el.style.left = spots[i] + '%';
    el.style.setProperty('--time', (24 + (i * 5) % 17) + 's');
    el.style.setProperty('--wait', -(i * 6.5 + 4) + 's');   // already airborne on load
    el.style.setProperty('--rest', (12 + (i * 23) % 70) + 'vh');
    el.style.setProperty('--scale', (0.8 + (i % 3) * 0.14).toFixed(2));
  }

  // Launch a wish from the lantern in chapter 4 so it joins the same sky lanterns
  // that have been flying since the page opened.
  window.Lanterns = {
    launch: function (text, x, y) {
      if (!text) return null;
      var el = addLantern(text);
      el.classList.add('lantern--wish');
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var speed = (vh + 300) / 26;                 // same pace as the background lanterns
      var rise = Math.max(140, y + 180);           // keep flying past the top edge
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.style.setProperty('--scale', '1');
      el.style.setProperty('--rise', rise + 'px');
      el.style.setProperty('--time', Math.max(6, rise / speed).toFixed(2) + 's');
      el.addEventListener('animationend', function () { el.remove(); });
      return el;
    }
  };
})();
