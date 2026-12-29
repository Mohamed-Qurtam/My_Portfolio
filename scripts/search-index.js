// The list behind the search window (palette.js). It is read from the pages themselves, so a new
// certificate, job, note or project is found without another edit.
//   searchIndex(lang, home, pages): `home` is the HTML of the home page in that language, `pages`
//   are the built pages: { slug, title, description, body, url }.
// An entry: k its kind, t the title, s the line under it, u the address, l more addresses of a
// credential, w words that also find it, n true when it is shown before anything is typed.

const TEXT = {
  en: {
    label: 'Search this site', close: 'Close', results: 'Results', hint: '↑ ↓ to move, Enter to open, Esc to close', more: 'Type to search jobs, skills and all {n} credentials too.',
    count: 'Results: {n}', none: 'Nothing found for “{q}”.',
    kinds: { page: 'Go to', project: 'Projects', note: 'Notes', job: 'Experience and education', skill: 'Skills', cert: 'Credentials', do: 'Actions' },
    notes: 'Technical notes', cv: 'CV', cvText: 'As a web page',
    language: 'Switch to Arabic', theme: 'Switch between light and dark', demo: 'Try the firewall demo', demoText: 'Send a connection through the rules', audit: 'Check a FortiGate configuration', auditText: 'The audit tool, in your browser',
    pdf: 'Download the CV', pdfText: 'PDF', source: 'Source code of this site', words: 'resume curriculum vitae'
  },
  ar: {
    label: 'البحث في الموقع', close: 'إغلاق', results: 'النتائج', hint: '↑ ↓ للتنقل، وEnter للفتح، وEsc للإغلاق', more: 'اكتب لتبحث أيضًا في الوظائف والمهارات وكل الشهادات والدورات، وعددها {n}.',
    count: 'عدد النتائج: {n}', none: 'لا توجد نتائج لعبارة «{q}».',
    kinds: { page: 'انتقل إلى', project: 'المشاريع', note: 'ملاحظات تقنية', job: 'الخبرات والتعليم', skill: 'المهارات', cert: 'الشهادات والتدريب', do: 'إجراءات' },
    notes: 'ملاحظات تقنية', cv: 'السيرة الذاتية', cvText: 'صفحة ويب بالإنجليزية',
    language: 'التبديل إلى الإنجليزية', theme: 'التبديل بين الوضع الفاتح والداكن', demo: 'جرّب محاكاة الجدار الناري', demoText: 'مرّر اتصالًا عبر القواعد', audit: 'افحص إعدادات FortiGate', auditText: 'أداة التدقيق داخل متصفحك',
    pdf: 'تنزيل السيرة الذاتية', pdfText: 'ملف PDF بالإنجليزية', source: 'الكود المصدري لهذا الموقع', words: 'سي في CV resume'
  }
};
/** Other words for the ways to get in touch. */
const ALSO = [['mailto:', 'email mail message'], ['tel:', 'phone call mobile'], ['https://wa.me', 'whatsapp chat message']];
const PDF = '/Mohamed-Qurtam-Network-Security-Engineer.pdf';
const SOURCE = 'https://github.com/Mohamed-Qurtam/My_Portfolio';

/** What a visitor reads in a piece of HTML. */
const plain = (html) => html.replace(/<!--[\s\S]*?-->|<(svg|script)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&copy;/g, '©').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#8288;|[\u200e\u200f\u2060]/g, '').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
/** Each word of a text once. */
const words = (text) => [...new Set(text.toLowerCase().split(/[\s"“”«»(),:;.?!،؛؟]+/))].filter((word) => word.length > 1).join(' ');

function searchIndex(lang, home, pages) {
  const text = TEXT[lang];
  const root = lang === 'ar' ? '/ar' : '/';
  const all = (pattern) => [...home.matchAll(pattern)].map((match) => match[1]);
  const part = (html, pattern) => plain((html.match(pattern) || ['', ''])[1]);
  const need = (what, list, least) => { if (list.length < least) throw new Error(`Search: found ${list.length} ${what} in the ${lang} home page`); return list; };

  const sections = need('sections', all(/(<li><a href="#[\w-]+" class="nav__link">[\s\S]*?<\/a>)/g), 6).map((link) => {
    const id = link.match(/#([\w-]+)/)[1];
    const inside = (home.match(new RegExp(`<section [^>]*id="${id}"[\\s\\S]*?</section>`)) || [''])[0];
    const labels = [...inside.matchAll(/class="knob[ "][^>]*aria-label="([^"]+)"/g)].map((match) => match[1]).join(' ');
    const known = id === 'about' || id === 'contact' ? words(`${plain(inside)} ${labels}`) : ''; // the others are in the list with all they hold
    return { k: 'page', t: plain(link), u: `${root}#${id}`, n: 1, w: `${id} ${known}`.trim() };
  });
  const projects = pages.filter((page) => page.slug.startsWith('projects/')).map((page) => ({ k: 'project', t: page.title, s: page.description, u: page.url, n: 1, w: words(plain(page.body)) }));
  const notesPage = pages.find((page) => page.slug === 'notes');
  const notes = need('notes', [...notesPage.body.matchAll(/<section class="part" id="([\w-]+)"[^>]*>\s*<h2>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g)], 4)
    .map(([, id, title, body]) => ({ k: 'note', t: plain(title), u: `${notesPage.url}#${id}`, n: 1, w: words(plain(body)) }));
  const jobs = need('jobs', [...home.matchAll(/<li class="timeline-item" id="([\w-]+)">([\s\S]*?)(?=<li class="timeline-item"|<\/ol>)/g)], 5)
    .map(([, id, html]) => ({ k: 'job', t: part(html, /__role">([\s\S]*?)<\/h3>/), s: `${part(html, /__company">([\s\S]*?)<\/p>/)} · ${part(html, /__date">([\s\S]*?)<\/p>/)}`, u: `${root}#${id}`, w: words(plain(html)) }));
  const degree = { k: 'job', t: part(home, /id="eduLink"[^>]*>([\s\S]*?)<\/a>/), s: part(home, /class="edu__uni">([\s\S]*?)<\/p>/), u: `${root}#education`, w: words(part(home, /class="edu__honors">([\s\S]*?)<\/p>/)) };
  const skills = need('skills', all(/(<article class="skill">[\s\S]*?<\/article>)/g), 5)
    .map((html) => ({ k: 'skill', t: part(html, /skill__title">([\s\S]*?)<\/h3>/), s: part(html, /skill__desc">([\s\S]*?)<\/p>/), u: `${root}#skills`, w: words(part(html, /class="tags"[^>]*>([\s\S]*?)<\/ul>/)) }));
  const certs = need('credentials', all(/(<li class="cert"[\s\S]*?<\/li>)/g), 30).map((html) => {
    const more = html.match(/data-links='([^']+)'/), link = html.match(/href="([^"]+)"/);
    const by = [part(html, /cert__type">([\s\S]*?)<\/p>/), part(html, /cert__by">([\s\S]*?)<\/p>/)].filter(Boolean).join(' · ');
    return { k: 'cert', t: part(html, /cert__title">([\s\S]*?)<\/h3>/), s: by, u: link ? link[1].replace(/&amp;/g, '&') : `${root}#${html.match(/ id="([\w-]+)"/)[1]}`, ...(more ? { l: JSON.parse(more[1].replace(/&amp;/g, '&')) } : {}) };
  });
  // Email, GitHub, LinkedIn and WhatsApp, with the names they have in Contact.
  const contacts = need('contacts', [...home.matchAll(/<a class="knob[ "][^>]*>/g)], 5).map(([tag]) => {
    const [title, ...rest] = plain(tag.match(/aria-label="([^"]+)"/)[1]).split(': ');
    const u = tag.match(/href="([^"]+)"/)[1];
    return { k: 'do', t: title, s: rest.join(': '), u, n: 1, w: ALSO.find(([start]) => u.startsWith(start))?.[1] };
  });

  return {
    text: { ...text, more: text.more.replace('{n}', lang === 'ar' ? String(certs.length).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : certs.length) },
    entries: [
      ...sections,
      { k: 'page', t: text.notes, s: notesPage.description, u: notesPage.url, n: 1 },
      { k: 'page', t: text.cv, s: text.cvText, u: '/cv', n: 1, w: text.words },
      ...projects, ...notes, ...jobs, degree, ...skills, ...certs,
      { k: 'do', t: text.demo, s: text.demoText, u: `${root}#firewallDemo`, n: 1 },
      { k: 'do', t: text.audit, s: text.auditText, u: `${pages.find((page) => page.slug === 'projects/firewall-policy-audit').url}#bench`, n: 1 },
      { k: 'do', t: text.theme, u: '', n: 1, w: 'theme dark light mode' },
      { k: 'do', t: text.language, u: 'language', n: 1, w: 'language english arabic' },
      { k: 'do', t: text.pdf, s: text.pdfText, u: PDF, n: 1, w: text.words },
      ...contacts,
      { k: 'do', t: text.source, s: 'GitHub', u: SOURCE, n: 1 }
    ]
  };
}

module.exports = { searchIndex, plain, SOURCE };
