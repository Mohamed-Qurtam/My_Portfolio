// Builds the project pages, the notes, their feeds and the web CV from content/pages, puts
// the detection chart into the home pages, writes the lists for the search, and makes the
// small copies of the styles and scripts that visitors load (assets/). No packages needed.
//   node scripts/build-pages.js          write the pages
//   node scripts/build-pages.js --check  fail if a page differs from its source (CI)
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const { searchIndex, SOURCE } = require('./search-index.js');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const check = process.argv.includes('--check');
const SITE = 'https://qurtamportfolio.vercel.app';
const CSP = JSON.parse(read('vercel.json')).headers[0].headers[0].value.replace(/ frame-ancestors[^;]+;/, '');

/** CSS without comments and spare white space. Text in quotes stays as it is. */
const smallCss = (css) => css
  .replace(/('[^'\n]*'|"[^"\n]*")|\/\*[\s\S]*?\*\/|\s+/g, (match, quoted) => quoted || (match[0] === '/' ? '' : ' '))
  .replace(/('[^'\n]*'|"[^"\n]*")|\s*([{};,])\s*|:\s+/g, (match, quoted, sign) => quoted || sign || ':')
  .replace(/;}/g, '}').trim() + '\n';
/** JavaScript without indentation and without comments that have their lines to themselves.
    Nothing else is touched, so do not write text over several lines in a `template`. */
const smallJs = (js) => js
  .replace(/^[ \t]*\/\*(?:(?!\*\/)[\s\S])*\*\/[ \t]*$/gm, '')
  .split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('//')).join('\n') + '\n';

const ASSETS = {
  'assets/site.css': smallCss(read('index.css')),
  'assets/site-ar.css': smallCss(read('index.css') + read('fonts/arabic.css')), // one file, so Arabic waits for one request
  'assets/site.js': smallJs(read('index.js')),
  'assets/theme.js': smallJs(read('theme.js')),
  'assets/palette.js': smallJs(read('palette.js')),
  // One module: the checks from the lab, and the page around them.
  'assets/audit.js': smallJs(read('labs/fortigate-policy-audit/fgt_audit.mjs').replace(/^export /gm, '') + read('audit-page.js').replace(/^import .+\n/m, ''))
};
/** The address of an asset carries a mark of its content. Browsers keep it for a year
    (vercel.json) and still fetch it again as soon as it changes. */
const asset = (file) => `/${file}?v=${createHash('sha256').update(ASSETS[file]).digest('hex').slice(0, 10)}`;
const stamp = (html) => html.replace(/\/(assets\/[\w.-]+)\?v=\w*/g, (_, file) => asset(file));

/** What the search can find, one list for each language. */
const LISTS = { en: 'search.json', ar: 'search-ar.json' };

// The last page is in English only.
const PAGES = [
  { slug: 'projects/media-storage-optimization', nav: 'projects' },
  { slug: 'projects/graduation-network', nav: 'projects' },
  { slug: 'projects/fortigate-splunk-detections', nav: 'projects' },
  { slug: 'projects/firewall-policy-audit', nav: 'projects' },
  { slug: 'projects/archive', nav: 'projects' },
  { slug: 'notes', nav: 'notes' },
  { slug: 'cv', nav: 'cv', only: 'en' }
];

const WORDS = {
  en: { name: 'Mohamed Qurtam', site: 'Mohamed Qurtam — Portfolio', locale: 'en_US', image: 'og-card-v8.jpg', skip: 'Skip to content', home: 'MQurtam, home page', menu: 'Pages', projects: 'Projects', notes: 'Notes', cv: 'CV', footCv: 'CV', other: 'العربية', otherShort: 'ع', theme: 'Toggle light and dark theme', search: 'Search this site', source: 'Source code', copy: 'Copy', feed: 'Technical notes by Mohamed Qurtam', back: 'All projects', backHome: 'Home', contact: 'Get in touch', foot: '&copy; 2026 Mohamed Qurtam · Network &amp; Security Engineer', chart: 'Log events every 30 minutes on 20 December 2026. The six attacks are marked D1 to D6.', events: () => 'events' },
  ar: { name: 'محمد قرطام', site: 'محمد قرطام — Portfolio', locale: 'ar_EG', image: 'og-card-ar-v7.jpg', skip: 'تخطَّ إلى المحتوى', home: 'MQurtam، الصفحة الرئيسية', menu: 'الصفحات', projects: 'المشاريع', notes: 'ملاحظات تقنية', cv: 'CV', footCv: 'السيرة الذاتية (بالإنجليزية)', other: 'English', otherShort: 'EN', theme: 'تبديل الوضع الفاتح والداكن', search: 'البحث في الموقع', source: 'الكود المصدري', copy: 'نسخ', feed: 'ملاحظات تقنية — محمد قرطام', back: 'كل المشاريع', backHome: 'الرئيسية', contact: 'تواصل معي', foot: '&copy; ٢٠٢٦ محمد قرطام · مهندس شبكات وأمن سيبراني', chart: 'عدد أحداث السجل كل ٣٠ دقيقة يوم ٢٠ ديسمبر ٢٠٢٦. الهجمات الستة مُعلّمة من D1 إلى D6.', events: (n) => (n % 100 >= 3 && n % 100 <= 10 ? 'أحداث' : n % 100 > 10 ? 'حدثًا' : 'حدث') }
};

const NEXT = { en: 'Next project', ar: 'المشروع التالي' };
const EXT = '<svg class="ext" width="16" height="16" aria-hidden="true"><use href="#i-ext" /></svg>';
const digits = (value, lang) => (lang === 'ar' ? String(value).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(value));

/** Bars of the lab's own sample log. Alert times are what detections.py prints for that file. */
function chart(lang, wide) {
  const ALERTS = { D3: '02:16', D5: '02:21', D1: '03:10', D2: '14:40', D6: '15:00', D4: '22:00' };
  const slot = (time) => Number(time.slice(0, 2)) * 2 + (Number(time.slice(3, 5)) >= 30 ? 1 : 0);
  const counts = Array(48).fill(0);
  for (const [, time] of read('labs/fortigate-splunk-detections/samples/fortigate.log').matchAll(/ time=(\d\d:\d\d)/g)) counts[slot(time)]++;
  const width = 320, floor = 122, top = 30, step = width / 48, max = Math.max(...counts);
  // The names of the attacks come from the table on the project page.
  const finds = Object.fromEntries([...read(`content/pages/fortigate-splunk-detections.${lang}.html`).matchAll(/<td role="cell">(D\d)<\/td><td role="cell">([^<]+)</g)].map((m) => [m[1], m[2]]));
  const marked = new Map();
  for (const [name, time] of Object.entries(ALERTS)) marked.set(slot(time), [...(marked.get(slot(time)) || []), name]);
  const y = (n) => floor - Math.max(1.5, n / max * (floor - top));
  const f = (n) => Number(n.toFixed(1));
  const bars = counts.map((n, i) => {
    const time = `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`;
    const names = marked.get(i);
    return `<rect${names ? ' class="is-alert"' : ''} x="${f(i * step + 1)}" y="${f(y(n))}" width="${f(step - 2)}" height="${f(floor - y(n))}" rx="1"><title>${digits(time, lang)}: ${digits(n, lang)} ${WORDS[lang].events(n)}${names ? `. ${names.map((name) => `${name}: ${finds[name]}`).join('. ')}` : ''}</title></rect>`;
  });
  // Two alerts in one bar, or in neighbouring bars, are stacked over the tallest bar the text covers.
  const above = (i) => y(Math.max(...counts.slice(Math.max(0, i - 1), i + 2))) - 4;
  const labels = [...marked].flatMap(([i, names]) => {
    const row = marked.has(i - 1) ? marked.get(i - 1).length : 0;
    const base = marked.has(i - 1) ? above(i - 1) : above(i);
    const x = (marked.has(i - 1) ? i - 1 : i) * step + step / 2;
    return names.map((name, k) => `<text class="chart__alert" x="${f(x)}" y="${f(base - (row + k) * 13)}" text-anchor="middle">${name}</text>`);
  });
  const scale = `<path d="M0 ${f(y(50))}H${width}" /><text x="0" y="${f(y(50) - 3)}">${digits(50, lang)}</text>`;
  const ticks = [0, 6, 12, 18, 24].map((h) => `<text x="${h * 2 * step}" y="138" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${digits(`${String(h).padStart(2, '0')}:00`, lang)}</text>`);
  return `<svg class="chart${wide ? ' chart--wide' : ''}" viewBox="0 0 ${width} 142" role="img" aria-label="${WORDS[lang].chart}">${scale}<path d="M0 ${floor}.5H${width}" />${bars.join('')}${labels.join('')}${ticks.join('')}</svg>`;
}

/** A page source: the comment at its top (title, description) and the body under it. */
function source(slug, lang) {
  const [, head, body] = read(`content/pages/${slug.replace('projects/', '')}.${lang}.html`).match(/^<!--\n([\s\S]*?)\n-->\n([\s\S]*)$/);
  return { meta: Object.fromEntries(head.split('\n').map((line) => line.split(/:\s(.*)/).slice(0, 2))), body };
}

/** The address of a page without the name of the site. */
const address = (slug, lang) => `${lang === 'ar' ? '/ar' : ''}/${slug}`;
const text = (html) => html.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** The notes for feed readers, whole and with links that work outside the site. */
function feed(lang) {
  const { meta, body } = source('notes', lang);
  const page = SITE + address('notes', lang);
  const notes = [...body.matchAll(/<section class="part" id="([\w-]+)" data-date="([\d-]+)">\s*<h2>(.*?)<\/h2>\s*<div>([\s\S]*?)\n {6}<\/div>/g)]
    .map(([, id, date, title, html]) => ({ link: `${page}#${id}`, date: new Date(date), title, html: html.replace(/^ {8}/gm, '').replace(/href="\//g, `href="${SITE}/`).trim() }));
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
<title>${WORDS[lang].feed}</title>
<link>${page}</link>
<atom:link href="${SITE + address('feed.xml', lang)}" rel="self" type="application/rss+xml" />
<description>${text(meta.description)}</description>
<language>${lang}</language>
<lastBuildDate>${new Date(Math.max(...notes.map((note) => note.date))).toUTCString()}</lastBuildDate>
${notes.map((note) => `<item>
<title>${note.title}</title>
<link>${note.link}</link>
<guid>${note.link}</guid>
<pubDate>${note.date.toUTCString()}</pubDate>
<description>${text(note.html.match(/<p>([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, ''))}</description>
<content:encoded><![CDATA[${note.html}]]></content:encoded>
</item>`).join('\n')}
</channel>
</rss>
`;
}

/** Each project page ends with a link to the one after it. */
function next(slug, lang) {
  const projects = PAGES.filter((page) => page.nav === 'projects');
  const { slug: to } = projects[(projects.findIndex((page) => page.slug === slug) + 1) % projects.length];
  const { meta } = source(to, lang);
  return `
    <p class="next"><a href="${lang === 'ar' ? '/ar' : ''}/${to}"><span>${NEXT[lang]}</span><strong>${(meta.heading || meta.title).replace(/&/g, '&amp;')}</strong><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></a></p>`;
}

function render({ slug, nav, only }, lang) {
  const t = WORDS[lang];
  const { meta, body } = source(slug, lang);
  const url = { en: address(slug, 'en'), ar: only ? '/ar' : address(slug, 'ar') };
  const self = SITE + url[lang];
  const home = lang === 'ar' ? '/ar' : '/';
  const flip = lang === 'ar' ? 'en' : 'ar';
  const html = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const data = {
    '@context': 'https://schema.org',
    '@type': slug === 'cv' ? 'ProfilePage' : slug === 'projects/archive' ? 'CollectionPage' : 'TechArticle',
    ...(slug === 'cv' || slug === 'projects/archive' ? { name: meta.title } : { headline: meta.title, author: { '@id': `${SITE}/#person`, '@type': 'Person', name: 'Mohamed Qurtam', url: `${SITE}/` } }),
    ...(slug === 'cv' ? { mainEntity: { '@id': `${SITE}/#person`, '@type': 'Person', name: 'Mohamed Qurtam', url: `${SITE}/` } } : {}),
    description: meta.description, inLanguage: lang, url: self
  };
  const fonts = lang === 'ar' ? ['alexandria-arabic', 'qurtam-sans'] : ['qurtam-sans']; // Arabic titles have English words too: one of the two coming late breaks their lines again
  const link = (key, href) => `<li><a class="nav__link" href="${href}"${nav === key ? ' aria-current="true"' : ''}>${t[key]}</a></li>`;
  const alternates = only ? '' : `
  <link rel="alternate" hreflang="en" href="${SITE}${url.en}">
  <link rel="alternate" hreflang="ar" href="${SITE}${url.ar}">
  <link rel="alternate" hreflang="x-default" href="${SITE}${url.en}">`;
  // Every heading of a section is a link to itself, so one note or one part can be shared.
  const content = body.trimEnd()
    .replace(/(<section class="part" id="([\w-]+)"[^>]*>\s*<h2>)(.*?)<\/h2>/g, '$1<a href="#$2">$3</a></h2>')
    .replace(/^ {8}<pre class="code"[\s\S]*?<\/pre>/gm, (code) => `        <div class="code-box">\n          <div class="code-box__bar"><span>SPL</span><button type="button" class="code__copy">${t.copy}</button></div>\n${code}\n        </div>`)
    .replace(/\{\{(chart|ext|sample)\}\}/g, (_, name) => ({ chart: () => chart(lang, true), ext: () => EXT, sample: () => text(read('labs/fortigate-policy-audit/samples/branch-fw.conf').trimEnd()) })[name]());

  return `<!DOCTYPE html>
<html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}>
<!-- Built from content/pages by scripts/build-pages.js. Edit the source, not this file. -->
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <script src="${asset('assets/theme.js')}"></script>
  ${fonts.map((name) => `<link rel="preload" href="/fonts/${name}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n  ')}
  <link rel="stylesheet" href="${asset(lang === 'ar' ? 'assets/site-ar.css' : 'assets/site.css')}">
  <script src="${asset('assets/site.js')}" defer></script>
  <title>${html(meta.title)} — ${t.name}</title>
  <meta name="description" content="${html(meta.description)}">
  <meta name="author" content="Mohamed Ahmed Qurtam">
  <link rel="canonical" href="${self}">${alternates}${slug === 'notes' ? `
  <link rel="alternate" type="application/rss+xml" title="${t.feed}" href="${address('feed.xml', lang)}">` : ''}
  <meta property="og:title" content="${html(meta.title)}">
  <meta property="og:description" content="${html(meta.description)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${self}">
  <meta property="og:site_name" content="${t.site}">
  <meta property="og:locale" content="${t.locale}">
  <meta property="og:image" content="${SITE}/images/${meta.picture || t.image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data)}</script>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
  <meta http-equiv="Content-Security-Policy" content="${CSP}">
</head>
<body id="top">
  <a href="#main" class="skip-link">${t.skip}</a>
  <svg class="sprite" aria-hidden="true"><symbol id="i-ext" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9" /></symbol></svg>
  <header class="nav">
    <div class="nav__inner">
      <a href="${home}" class="nav__wordmark" dir="ltr" aria-label="${t.home}"><span>M</span>Qurtam</a>
      <nav class="nav__pages" aria-label="${t.menu}">
        <ul class="nav__links" role="list">
          ${link('projects', `${home}#projects`)}
          ${link('notes', lang === 'ar' ? '/ar/notes' : '/notes')}
        </ul>
      </nav>
      <div class="nav__actions">
        <button type="button" class="nav__search" id="navSearch" aria-haspopup="dialog" data-search
          data-module="${asset('assets/palette.js')}" data-list="${asset(`assets/${LISTS[lang]}`)}"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" /></svg><span class="sr-only">${t.search}</span><kbd${lang === 'ar' ? ' dir="ltr"' : ''}>Ctrl K</kbd></button>
        <a href="/cv" class="nav__cv"${lang === 'ar' ? ' hreflang="en"' : ''}${nav === 'cv' ? ' aria-current="page"' : ''}>${t.cv}</a>
        <a href="${url[flip]}" class="nav__lang-btn" lang="${flip}" hreflang="${flip}" aria-label="${lang === 'ar' ? 'EN, ' : ''}${t.other}"><span class="nav__lang-full">${t.other}</span><span class="nav__lang-short" aria-hidden="true">${t.otherShort}</span></a>
        <button type="button" class="nav__theme-btn" id="navThemeToggle" aria-label="${t.theme}">
          <svg class="nav__theme-icon nav__theme-icon--sun" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.220 4.220l1.420 1.420M18.360 18.360l1.420 1.420M1 12h2M21 12h2M4.220 19.780l1.420-1.420M18.360 5.640l1.420-1.420" /></svg>
          <svg class="nav__theme-icon nav__theme-icon--moon" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.790A9 9 0 1 1 11.210 3 7 7 0 0 0 21 12.790z" /></svg>
        </button>
      </div>
    </div>
    <span class="nav__progress" aria-hidden="true"></span>
  </header>

  <main id="main" class="page page--${slug.split('/').pop()} container">
    <p class="page__back"><a href="${nav === 'projects' ? `${home}#projects` : home}"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>${nav === 'projects' ? t.back : t.backHome}</a></p>
    <h1 class="page__title">${html(meta.heading || meta.title)}</h1>
${stamp(content)}${nav === 'projects' ? next(slug, lang) : ''}
  </main>

  <footer class="footer">
    <div class="container">
      <div class="footer__inner">
        <ul class="footer__links" role="list">
          <li><a href="${home}#projects">${t.projects}</a></li>
          <li><a href="${lang === 'ar' ? '/ar/notes' : '/notes'}">${t.notes}</a></li>
          <li><a href="/cv"${lang === 'ar' ? ' hreflang="en"' : ''}>${t.footCv}</a></li>
          <li><a href="${home}#contact">${t.contact}</a></li>
          <li><a href="${SOURCE}" target="_blank" rel="noopener noreferrer">${t.source}</a></li>
        </ul>
        <p class="footer__copy">${t.foot}</p>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

for (const [lang, file] of Object.entries(LISTS)) {
  const pages = PAGES.filter((page) => !page.only).map(({ slug }) => { const { meta, body } = source(slug, lang); return { slug, title: meta.heading || meta.title, description: meta.description, body, url: address(slug, lang) }; });
  ASSETS[`assets/${file}`] = `${JSON.stringify(searchIndex(lang, read(lang === 'ar' ? 'ar.html' : 'index.html'), pages))}\n`;
}

const outputs = { ...ASSETS, '404.html': stamp(read('404.html')), 'feed.xml': feed('en'), 'ar/feed.xml': feed('ar') };
for (const page of PAGES) {
  for (const lang of page.only ? [page.only] : ['en', 'ar']) outputs[`${lang === 'ar' ? 'ar/' : ''}${page.slug}.html`] = render(page, lang);
}
for (const [file, lang] of [['index.html', 'en'], ['ar.html', 'ar']]) {
  outputs[file] = stamp(read(file)).replace(/(<!-- chart -->)[\s\S]*?(<!-- \/chart -->)/, (_, open, close) => open + chart(lang) + close);
}

let stale = 0;
for (const [file, text] of Object.entries(outputs)) {
  const target = path.join(root, file);
  if (fs.existsSync(target) && fs.readFileSync(target, 'utf8') === text) continue;
  stale++;
  if (check) { console.error(`Error: ${file} is out of date. Run "npm run build".`); continue; }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
  console.log(`wrote ${file}`);
}
if (check && stale) process.exit(1);
console.log(`${Object.keys(outputs).length} files ${check ? 'match their source' : 'built'}`);
