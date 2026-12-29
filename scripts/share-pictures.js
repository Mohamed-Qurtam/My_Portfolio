// The pictures other sites show when a project page or the notes are shared: the title and the
// page's own figure. Run it after changing one of them, with a new number in "picture:" at the top
// of the file in content/pages. It needs Playwright, which the site itself does not use:
//   npm install -g playwright && npx playwright install chromium
//   NODE_PATH=$(npm root -g) node scripts/share-pictures.js [part of a name]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const only = process.argv[2] || '';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const WORDS = { en: ['Mohamed Qurtam', 'Network & Security Engineer'], ar: ['محمد قرطام', 'مهندس شبكات وأمن سيبراني'] };
const SITE = 'https://qurtamportfolio.vercel.app';

const STYLE = `
  body > :not(.share) { display: none !important; }
  .share { position: fixed; inset: 0; z-index: 99; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 26px; padding: 52px 72px 40px; background: radial-gradient(60rem 34rem at 100% 0, rgb(63 216 154 / .16), transparent 70%), var(--bg); }
  .share h1 { font-size: 62px; font-weight: 800; font-stretch: var(--wide); line-height: 1.04; letter-spacing: -.035em; text-wrap: balance; }
  [lang='ar'] .share h1 { font-size: 58px; line-height: 1.25; letter-spacing: 0; }
  .share__figure { display: grid; align-items: center; min-height: 0; }
  .share__by { display: flex; gap: 14px; color: var(--text-2); font-size: 21px; }
  .share__by strong { color: var(--accent); font-weight: 600; }
  .share__by span { margin-inline-start: auto; color: var(--text-3); }
  .share .figure { padding: 0; border: 0; background: none; }
  .share .chart { display: block; width: auto; max-width: none; height: 326px; }
  [lang='ar'] .share .chart { height: 300px; }
  .share .bench { zoom: 1.25; border-radius: 22px; }
  .share :is(.bench__head, .bench__bar) { display: none; }
  .share :is(.bench__config, .bench__result) { height: 300px; }
  .share .bench__text { overflow: hidden; }
  .share .bench__list { overflow: hidden; }
  .share .topo { font-size: 21px; }
  .share .topo small { font-size: 16.5px; }
  .share .topo__node, .share .topo__core { padding-block: 10px; }
  .share ol.share__notes { display: grid; gap: 14px; font-size: 34px; font-weight: 500; line-height: 1.35; }
  .share__notes li { padding-block-start: 14px; border-block-start: 1px solid var(--line-2); }
`;

/** Runs in the page: only the title, the figure and the name stay. */
function compose([name, role, address]) {
  const el = (tag, className, ...content) => { const node = document.createElement(tag); node.className = className; node.append(...content); return node; };
  const figure = el('div', 'share__figure');
  const notes = [...document.querySelectorAll('.part[data-date] h2')].map((title) => el('li', '', title.textContent));
  const own = document.querySelector('.bench') || document.querySelector('.figure svg.chart') || document.querySelector('.figure');
  if (notes.length) figure.append(el('ol', 'share__notes', ...notes));
  else { own.querySelectorAll('figcaption').forEach((node) => node.remove()); figure.append(own); }
  document.body.append(el('div', 'share', el('h1', '', document.querySelector('h1').textContent), figure,
    el('p', 'share__by', el('strong', '', name), role, el('span', '', address))));
  const hit = document.querySelector('.hit');
  if (hit) hit.click(); // marks its lines again, in the new size
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, bypassCSP: true, reducedMotion: 'reduce' });
  await context.route('**/*', (route) => { // the files of this folder, as the site would send them
    const { pathname } = new URL(route.request().url());
    const file = [pathname, `${pathname}.html`].map((name) => path.join(root, name)).find((name) => fs.existsSync(name) && fs.statSync(name).isFile());
    return file ? route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] }) : route.abort();
  });
  for (const file of fs.readdirSync(path.join(root, 'content/pages')).sort()) {
    const [, slug, lang] = file.match(/^(.+)\.(en|ar)\.html$/);
    const [, picture] = fs.readFileSync(path.join(root, 'content/pages', file), 'utf8').match(/^picture: (.+)$/m) || [];
    if (!picture || !picture.includes(only)) continue;
    const page = await context.newPage();
    await page.goto(`${SITE}${lang === 'ar' ? '/ar' : ''}/${slug === 'notes' ? '' : 'projects/'}${slug}`);
    if (await page.locator('.bench').count()) { await page.locator('#bench').scrollIntoViewIfNeeded(); await page.locator('.hit').first().waitFor(); }
    await page.addStyleTag({ content: STYLE });
    await page.evaluate(compose, [...WORDS[lang], new URL(SITE).host]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(root, 'images', picture), type: 'jpeg', quality: 86 });
    console.log(`images/${picture}`);
    await page.close();
  }
  await browser.close();
})();
