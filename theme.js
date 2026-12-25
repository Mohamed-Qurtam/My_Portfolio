/* Runs before first paint: restores the saved theme so the page never flashes. */
(function () {
  var root = document.documentElement;
  var theme = 'dark';
  try { if (localStorage.getItem('qt-theme') === 'light') theme = 'light'; } catch (e) { /* storage blocked */ }
  root.dataset.theme = theme;
  root.classList.add('js');
  var meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = theme === 'light' ? '#f7f9fc' : '#0e1012';
  document.head.appendChild(meta);
})();
