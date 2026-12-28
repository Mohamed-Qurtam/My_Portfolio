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
  var meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = theme === 'light' ? '#f5f9f7' : '#091512';
  document.head.appendChild(meta);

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
