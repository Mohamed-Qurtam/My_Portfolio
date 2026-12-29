// Static security checks for the published pages: no inline event handlers,
// no javascript: URLs in href/src/action/formaction, and every target="_blank"
// link carries rel="noopener noreferrer".
const fs = require('fs');

const listed = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => `${dir}/${f}`) : []);
const files = ['index.html', 'ar.html', '404.html', 'cv.html', 'notes.html', 'ar/notes.html', ...listed('projects'), ...listed('ar/projects')];

/** Returns the first tag that closes in the wrong place, or nothing. */
function unbalanced(html) {
  const open = [];
  const noEnd = /^(?:meta|link|img|br|input|hr|source|path|circle|rect|line|use)$/;
  const text = html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, '');
  for (const [tag, end, name] of text.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi)) {
    if (noEnd.test(name) || tag.endsWith('/>')) continue;
    if (!end) open.push(name);
    else if (open.pop() !== name) return tag;
  }
  return open.pop();
}
let failed = false;

for (const file of files) {
  const html = fs.readFileSync(file, 'utf8');

  const handlers = html.match(/\son[a-z]+\s*=\s*["']/gi) || [];
  if (handlers.length) {
    console.error(`Error: inline event handler in ${file}: ${handlers.join(', ')}`);
    failed = true;
  }

  // Only real URL positions count. The word "JavaScript:" in prose (a project
  // description, for example) is not a javascript: URL and must not fail the build.
  const jsUrls = html.match(/(?:href|src|action|formaction)\s*=\s*["']\s*javascript:/gi) || [];
  if (jsUrls.length) {
    console.error(`Error: javascript: URL in ${file}: ${jsUrls.join(', ')}`);
    failed = true;
  }

  const blanks = html.match(/<a\s+[^>]*target=["']_blank["'][^>]*>/gi) || [];
  for (const tag of blanks) {
    if (!/rel=["'][^"']*noopener/i.test(tag) || !/rel=["'][^"']*noreferrer/i.test(tag)) {
      console.error(`Insecure target=_blank link in ${file}: ${tag.slice(0, 160)}`);
      failed = true;
    }
  }

  console.log(`${file}: ${blanks.length} target=_blank links checked`);
}

// Local files and in-page anchors must exist, and both languages must stay in step.
const counts = {}, addresses = {};
for (const file of files) {
  const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const problems = ids.filter((id, i) => ids.indexOf(id) !== i).map((id) => `duplicate id "${id}"`);

  for (const [, url] of html.matchAll(/\s(?:href|src|data-module|data-list)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:|\/\/)/i.test(url)) continue;
    if (url.startsWith('#')) {
      if (!ids.includes(url.slice(1))) problems.push(`broken anchor ${url}`);
      continue;
    }
    const local = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\//, '');
    const target = !local ? 'index.html' : fs.existsSync(`${local}.html`) ? `${local}.html` : local;
    if (!fs.existsSync(target)) problems.push(`missing file ${url}`);
    else if (url.includes('#') && !fs.readFileSync(target, 'utf8').includes(` id="${url.split('#')[1]}"`)) problems.push(`broken anchor ${url}`);
  }
  for (const [, set] of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const url of set.split(',').map((part) => part.trim().split(/\s+/)[0])) if (!fs.existsSync(url.replace(/^\//, ''))) problems.push(`missing file ${url}`);
  }
  for (const [, picture] of html.matchAll(/(?:og|twitter):image" content="https:\/\/[^/]+\/([^"]+)"/g)) if (!fs.existsSync(picture)) problems.push(`missing share picture ${picture}`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch (error) { problems.push(`invalid JSON-LD: ${error.message}`); }
  }
  // "Backed by" links in Skills show how many credentials they find; the number must be true.
  const credentials = [...html.matchAll(/<li class="cert"[\s\S]*?<\/li>/g)].map(([li]) => li.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').toLowerCase());
  for (const [, term, shown] of html.matchAll(/data-find="([^"]+)">[^<]*<span>([^<]+)<\/span>/g)) {
    const words = term.toLowerCase().split(/\s+/);
    const found = credentials.filter((text) => words.every((w) => text.includes(w))).length;
    const stated = Number(shown.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    if (found !== stated) problems.push(`"${term}" says ${stated} credentials but finds ${found}`);
  }
  if (unbalanced(html)) problems.push(`tags do not match near ${unbalanced(html)}`);
  problems.forEach((p) => console.error(`Error in ${file}: ${p}`));
  if (problems.length) failed = true;
  addresses[file] = ids.filter((id) => /^(?:cert|job)-/.test(id)).join(' ');

  counts[file] = {
    credentials: (html.match(/<li class="cert"/g) || []).length,
    badges: (html.match(/class="vendor"/g) || []).length,
    projects: (html.match(/<article class="(?:repo-card|lab)"/g) || []).length,
    notes: (html.match(/class="repo-note"/g) || []).length,
    sections: (html.match(/<h2/g) || []).length,
    points: (html.match(/<li>/g) || []).length,
    links: (html.match(/<a /g) || []).length,
    proofs: (html.match(/data-find="/g) || []).length,
    demo: (html.match(/data-case="/g) || []).length,
    jobs: (html.match(/<li class="timeline-item"/g) || []).length
  };
}
for (const file of files.filter((f) => !/^(?:ar[./]|404|cv)/.test(f))) {
  const arabic = file === 'index.html' ? 'ar.html' : `ar/${file}`;
  if (JSON.stringify(counts[file]) !== JSON.stringify(counts[arabic])) {
    console.error(`Error: ${file} and ${arabic} differ:`, counts[file], counts[arabic]);
    failed = true;
  }
  // The language button keeps the address, so a credential or a job has the same one in both.
  if (addresses[file] !== addresses[arabic]) {
    console.error(`Error: the credentials or jobs of ${file} and ${arabic} have different ids or another order`);
    failed = true;
  }
}
// Everything the search can open must exist, and both languages must find the same.
const found = ['assets/search.json', 'assets/search-ar.json'].map((file) => JSON.parse(fs.readFileSync(file, 'utf8')).entries.map(({ k, u }) => {
  const [path, id] = u.split('#');
  const target = path === '/' || (!path && file.endsWith('search.json')) ? 'index.html' : !path ? 'ar.html' : fs.existsSync(`.${path}.html`) ? `.${path}.html` : `.${path}`;
  if (/^[/#]/.test(u) && (!fs.existsSync(target) || (id && !fs.readFileSync(target, 'utf8').includes(` id="${id}"`)))) {
    console.error(`Error: ${file} leads to ${u}, which does not exist`);
    failed = true;
  }
  return `${k} ${u.replace(/^\/ar(?=$|[/#])/, '').replace(/^\/(?=#|$)/, '')}`;
}));
if (found[0].join() !== found[1].join()) {
  console.error('Error: the search lists of the two languages differ:', found[0].filter((one) => !found[1].includes(one)), found[1].filter((one) => !found[0].includes(one)));
  failed = true;
}
const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
for (const file of files.filter((f) => f !== '404.html')) {
  const canonical = fs.readFileSync(file, 'utf8').match(/rel="canonical" href="([^"]*)"/)[1];
  if (sitemap.includes(`<loc>${canonical}</loc>`)) continue;
  console.error(`Error: ${file} is not in sitemap.xml`);
  failed = true;
}
// The number on the home page is the number of checks in the audit tool.
const checks = (fs.readFileSync('labs/fortigate-policy-audit/fgt_audit.py', 'utf8').match(/^    "FGT\d+":/gm) || []).length;
if (!fs.readFileSync('index.html', 'utf8').includes(`data-count="${checks}"`)) {
  console.error(`Error: the audit tool has ${checks} checks, and index.html says something else`);
  failed = true;
}
// The canvas in the hero has its own copy of the colours (setupPerimeter); it must match index.css.
const css = fs.readFileSync('index.css', 'utf8');
const js = fs.readFileSync('index.js', 'utf8');
const TOKENS = { port: 'control-line', ok: 'accent', okInk: 'on-accent', deny: 'deny', denyFill: 'deny-fill', denyInk: 'on-deny', text: 'text', bg: 'bg' };
for (const [theme, block] of [['dark', css.split(':root {')[1]], ['light', css.split("[data-theme='light'] {")[1]]]) {
  const paint = js.match(new RegExp(`${theme}: \\{ (port:[^}]+)\\}`))[1];
  for (const [name, token] of Object.entries(TOKENS)) {
    const wanted = block.match(new RegExp(`--${token}: (#[0-9a-f]+);`))[1].replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
    if (paint.includes(`${name}: '${wanted}'`)) continue;
    console.error(`Error: ${theme} "${name}" in PAINT (index.js) is not --${token} (${wanted}) in index.css`);
    failed = true;
  }
}
console.log('Entries per language:', counts['index.html']);

if (failed) process.exit(1);
console.log('Static security and HTML link verification passed!');
