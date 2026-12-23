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

if (failed) process.exit(1);
console.log('Static security and HTML link verification passed!');
