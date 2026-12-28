/* Runs before first paint: restores the saved theme so the page never flashes, and
   gives the moving strips their single row at once so nothing jumps. */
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
})();
