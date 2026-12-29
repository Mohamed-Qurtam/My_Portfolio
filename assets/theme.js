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
tell('color-scheme', theme === 'light' ? 'only light' : 'dark');
addEventListener('load', function () {
if (!root.classList.contains('is-live')) root.classList.remove('js', 'moves');
setTimeout(function () { root.classList.add('is-ready'); }, 100);
});
var visit = performance.getEntriesByType('navigation')[0];
var reloaded = visit ? visit.type === 'reload' : performance.navigation && performance.navigation.type === 1;
if (!reloaded) return;
history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
var touched = false; // from then on the visitor decides where the page stands
['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (type) {
addEventListener(type, function () { touched = true; }, { once: true, passive: true });
});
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
