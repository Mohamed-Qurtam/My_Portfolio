/* Runs before first paint: restores the saved theme so the page never flashes, gives the
   moving strips their single row at once so nothing jumps, and starts a reloaded page at
   the top. */
(function () {
  var root = document.documentElement;
  var theme = 'dark';
  try { if (localStorage.getItem('qt-theme') === 'light') theme = 'light'; } catch (e) { /* storage blocked */ }
  root.dataset.theme = theme;
  root.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('moves');
  function tell(name, content) {
    var meta = document.createElement('meta');
    meta.name = name;
    meta.content = content;
    document.head.appendChild(meta);
  }
  tell('theme-color', theme === 'light' ? '#f6faf8' : '#06110e');
  // "only light" keeps the browser from darkening the light theme (Adaptive Dark Mode in Safari).
  tell('color-scheme', theme === 'light' ? 'only light' : 'dark');

  addEventListener('load', function () {
    // The main script did not arrive: the page as it is without JavaScript, with everything open.
    if (!root.classList.contains('is-live')) root.classList.remove('js', 'moves');
    // From now on links inside the page glide (index.css).
    setTimeout(function () { root.classList.add('is-ready'); }, 100);
  });

  // Reload: begin at the top, also when the address ends in a section. The Back button and
  // links to a section keep working as usual.
  var visit = performance.getEntriesByType('navigation')[0];
  var reloaded = visit ? visit.type === 'reload' : performance.navigation && performance.navigation.type === 1;
  if (!reloaded) return;
  history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  var touched = false; // from then on the visitor decides where the page stands
  ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (type) {
    addEventListener(type, function () { touched = true; }, { once: true, passive: true });
  });
  // The browser may still put the old place back, sometimes only after the page has loaded.
  function begin() { if (!touched && scrollY > 0) scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
  addEventListener('DOMContentLoaded', begin);
  addEventListener('scroll', begin);
  addEventListener('pageshow', function () {
    begin();
    setTimeout(function () {
      removeEventListener('scroll', begin);
      history.scrollRestoration = 'auto';
    }, 500);
  }, { once: true });
})();
