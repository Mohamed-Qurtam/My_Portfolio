// Static security checks for the published pages: no inline event handlers,
// no javascript: URLs in href/src/action/formaction, and every target="_blank"
// link carries rel="noopener noreferrer".
const fs = require('fs');

const files = ['index.html', 'ar.html', '404.html'];
let failed = false;

for (const file of files) {
  if (!fs.existsSync(file)) continue;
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
const counts = {};
for (const file of files) {
  const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const problems = ids.filter((id, i) => ids.indexOf(id) !== i).map((id) => `duplicate id "${id}"`);

  for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:|\/\/)/i.test(url)) continue;
    if (url.startsWith('#')) {
      if (!ids.includes(url.slice(1))) problems.push(`broken anchor ${url}`);
      continue;
    }
    const local = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\//, '');
    if (local && !fs.existsSync(local) && !fs.existsSync(`${local}.html`)) problems.push(`missing file ${url}`);
  }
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
  problems.forEach((p) => console.error(`Error in ${file}: ${p}`));
  if (problems.length) failed = true;

  counts[file] = {
    credentials: (html.match(/<li class="cert"/g) || []).length,
    badges: (html.match(/class="vendor"/g) || []).length,
    projects: (html.match(/<article class="repo-card"/g) || []).length,
    proofs: (html.match(/data-find="/g) || []).length,
    demo: (html.match(/data-case="/g) || []).length,
    jobs: (html.match(/<li class="timeline-item"/g) || []).length
  };
}
if (JSON.stringify(counts['index.html']) !== JSON.stringify(counts['ar.html'])) {
  console.error('Error: English and Arabic pages differ:', counts['index.html'], counts['ar.html']);
  failed = true;
}
console.log('Entries per language:', counts['index.html']);

if (failed) process.exit(1);
console.log('Static security and HTML link verification passed!');
