/* The audit tool on its own page: the checks of the lab run on the text in the field, in this
   browser. Nothing is sent anywhere. Loaded by setupBench in index.js. */
import { parseConfig, audit, survey, SEVERITIES } from './labs/fortigate-policy-audit/fgt_audit.mjs';

const MOST = 150; // findings on the page; more than anyone reads

const EN = {
  levels: { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' },
  found: (n, policies) => `${n === 1 ? 'finding' : 'findings'} in ${policies} ${policies === 1 ? 'policy' : 'policies'}`,
  clean: 'Nothing found by these 12 checks. NAT, IPv6 and the content of security profiles are not checked.',
  empty: 'No firewall policy in this text. Paste a full configuration backup, not an encrypted one.',
  lines: ([first, last]) => (first === last ? `line ${first}` : `lines ${first}–${last}`),
  title: (finding) => finding.title, detail: (finding) => finding.detail,
  more: (n) => `And ${n} more of lower severity.`,
  refused: ({ message, line, reason }) => (reason === 'open' ? `The block that begins in line ${line} is never closed, so this is not a complete backup.` : `Line ${line}: ${message}.`),
  show: 'Show the line', list: 'Findings', large: 'This file is larger than 8 MB.',
  unclear: 'No interface here has the role WAN, so FGT03, FGT05 and FGT07 have nothing to look at. Which one faces the internet?', none: 'Not set'
};
const AR = {
  levels: { critical: 'حرجة', high: 'عالية', medium: 'متوسطة', low: 'منخفضة' },
  found: (n, policies, number) => `${few(n) ? 'مشكلات' : 'مشكلة'} في ${{ 1: 'سياسة واحدة', 2: 'سياستين' }[policies] || `${number(policies)} ${few(policies) ? 'سياسات' : 'سياسة'}`}`,
  clean: 'لم تجد الفحوص الاثنا عشر أي مشكلة. لا تفحص الأداة NAT ولا IPv6 ولا محتوى Security Profiles.',
  empty: 'لا توجد سياسات جدار ناري في هذا النص. ألصق نسخة احتياطية كاملة وغير مشفّرة من الإعدادات.',
  lines: ([first, last], number) => (first === last ? `السطر ${number(first)}` : `السطور ${number(first)}–${number(last)}`),
  title: ({ check }) => ({
    FGT01: 'السماح لأي مصدر بالوصول إلى أي وجهة بأي خدمة', FGT02: 'السياسة تسمح بكل الخدمات',
    FGT03: 'منفذ للتحكم عن بُعد أو لقاعدة بيانات مفتوح للإنترنت بالكامل', FGT04: 'يمكن لمنطقة DMZ الاتصال بالشبكة الداخلية',
    FGT05: 'إدارة الجدار الناري متاحة من Interface متصلة بالإنترنت', FGT06: 'السماح ببروتوكول يرسل كلمات المرور دون تشفير',
    FGT07: 'السماح باتصالات الإنترنت دون Security Profiles', FGT08: 'سياسة لا تُطبَّق أبدًا، لأن سياسة قبلها تغطيها',
    FGT09: 'الجلسات المسموح بها لا تُسجَّل بالكامل', FGT10: 'ما يمنعه الـImplicit Deny لا يُسجَّل',
    FGT11: 'سياسة معطّلة لم تُحذف', FGT12: 'سياسة بلا اسم'
  })[check],
  detail: ({ check, facts: f }) => ({
    FGT01: () => `من ${f.from} إلى ${f.to}، والمصدر والوجهة all، والخدمة ALL`,
    FGT02: () => 'حدّد الخدمات المطلوبة بدلًا من ALL',
    FGT03: () => `المفتوح من ${f.from}: ${f.found.join('، ')}. استخدم VPN أو حدّد المصدر`,
    FGT04: () => `من ${f.from} إلى ${f.to}. إذا اختُرق خادم عام، فقد يصل إلى أجهزة المكتب`,
    FGT05: () => `المتاح من جهة الإنترنت: ${f.risky.join('، ')}`,
    FGT06: () => `${f.clear.join('، ')}: استخدم SSH أو SFTP بدلًا منه`,
    FGT07: () => 'لا يوجد IPS أو Antivirus أو Web Filter أو Application Control مطبَّق عليها',
    FGT08: () => `السياسة ${f.cover} التي تسبقها تطابق كل هذه الاتصالات`,
    FGT09: () => (f.off ? 'التسجيل متوقف' : 'تُسجَّل الأحداث الأمنية فقط. اضبط logtraffic على all'),
    FGT10: () => 'محاولات الفحص والاتصالات الممنوعة لا تترك أثرًا. فعّل fwpolicy-implicit-log',
    FGT11: () => 'احذفها، أو اكتب سبب بقائها',
    FGT12: () => 'أعطها اسمًا يوضح من يحتاج إليها ولماذا'
  })[check](),
  more: (n, number) => `و${number(n)} أخرى أقل خطورة.`,
  refused: ({ line, reason, value }, number) => ({
    next: `السطر ${number(line)}: كلمة next دون edit تسبقها.`, end: `السطر ${number(line)}: كلمة end دون config تسبقها.`,
    open: `القسم الذي يبدأ في السطر ${number(line)} لم يُغلق، فهذه ليست نسخة كاملة.`,
    address: `السطر ${number(line)}: القيمة «${value}» ليست عنوان IPv4.`, subnet: `السطر ${number(line)}: القيمة «${value}» ليست Subnet.`,
    mask: `السطر ${number(line)}: القيمة «${value}» ليست Netmask.`, port: `السطر ${number(line)}: القيمة «${value}» ليست رقم منفذ.`
  })[reason],
  show: 'اعرض السطر', list: 'المشكلات', large: 'حجم هذا الملف أكبر من ٨ ميجابايت.',
  unclear: 'لا توجد Interface دورها WAN في هذا النص، لذلك لا تجد الفحوص FGT03 وFGT05 وFGT07 ما تفحصه. أيّها متصلة بالإنترنت؟', none: 'غير محدد'
};
const few = (n) => n % 100 >= 3 && n % 100 <= 10;

export default function bench(section, { el, number, isArabic, still }) {
  const say = isArabic ? AR : EN;
  const field = section.querySelector('.bench__text');
  const file = section.querySelector('input[type=file]');
  const reset = section.querySelector('.bench__reset');
  const result = section.querySelector('.bench__result');
  const sample = field.defaultValue;

  const count = el('strong'), words = el('span');
  const total = el('p', { class: 'audit-sum__count' }, count, ' ', words);
  const bar = el('div', { class: 'audit-bar', 'aria-hidden': 'true' });
  const key = el('p', { class: 'audit-sum__key' });
  const message = el('p', { class: 'bench__message' });
  const pick = el('select', { id: 'benchWan' });
  const question = el('p', { class: 'bench__wan', hidden: '' }, el('label', { for: 'benchWan' }, say.unclear), pick);
  const list = el('ol', { class: 'bench__list', role: 'list', 'aria-label': say.list });
  result.append(el('div', { class: 'audit-sum', role: 'status' }, total, bar, key, message), question, list);

  let chosen = null, asked = '', took = 0, timer = 0, calm = still;

  /** Lays a mark on some lines of the field. `show` brings them into view, if they are not. */
  function mark([first, last], show = true) {
    const all = field.value.split('\n').length, style = getComputedStyle(field), room = parseFloat(style.paddingTop);
    // Over thousands of lines a rounded height would miss: a long text is measured instead.
    const line = all > 200 ? (field.scrollHeight - 2 * room) / all : parseFloat(style.lineHeight);
    const top = (first - 1) * line + room, size = (last - first + 1) * line;
    field.style.setProperty('--from', `${top}px`);
    field.style.setProperty('--size', `${size}px`);
    if (!show || (top >= field.scrollTop && top + size <= field.scrollTop + field.clientHeight)) return;
    field.scrollTo({ top: Math.max(0, top - room - 2 * line), left: 0, behavior: calm ? 'auto' : 'smooth' });
  }
  function choose(button, lines) {
    if (chosen) chosen.setAttribute('aria-pressed', 'false');
    chosen = button;
    button.setAttribute('aria-pressed', 'true');
    mark(lines);
  }
  function entry(finding) {
    const { severity, place, lines } = finding;
    const where = place.interface !== undefined ? `interface ${place.interface}`
      : `${place.vdom ? `${place.vdom}: ` : ''}${place.policy !== undefined ? `policy ${place.policy}${place.name ? ` (${place.name})` : ''}` : 'log setting'}`;
    const button = el('button', { type: 'button', class: 'hit', 'aria-pressed': 'false' },
      el('span', { class: `hit__level is-${severity}` }, say.levels[severity]),
      el('strong', {}, say.title(finding)),
      el('span', { class: 'hit__where' }, el('bdi', { dir: 'ltr' }, where), `: ${say.detail(finding)}`),
      el('span', { class: 'hit__lines' }, finding.check, ...(lines[0] ? [` · ${say.lines(lines, number)}`] : [])));
    if (lines[0]) button.addEventListener('click', () => choose(button, lines));
    else button.disabled = true; // the setting is missing, so there is no line to show
    return el('li', {}, button);
  }

  /** The interface that faces the internet, when the text does not say it. */
  function ask(names) {
    question.hidden = !names.length;
    if (names.join('\n') === asked) return;
    asked = names.join('\n');
    pick.replaceChildren(el('option', { value: '' }, say.none), ...names.map((name) => el('option', { value: name }, name)));
  }
  /** Reads the text again. While it cannot be read, half a word perhaps, the last findings stay, but faint. */
  function check() {
    const started = performance.now();
    let root = null, findings = [];
    chosen = null;
    field.style.removeProperty('--size');
    reset.hidden = field.value === sample;
    message.textContent = '';
    try {
      root = parseConfig(field.value);
      ask(survey(root).unclear);
      findings = audit(root, new Map(pick.value ? [[pick.value, 'wan']] : []));
    } catch (problem) {
      if (!problem.reason) throw problem;
      const lines = [problem.line, problem.line], typing = document.activeElement === field;
      const show = el('button', { type: 'button', class: 'bench__show' }, say.show);
      show.addEventListener('click', () => mark(lines));
      message.append(say.refused(problem, number), ' ', show);
      mark(lines, !typing); // the text must not move away under somebody who types
    }
    const refused = !!message.firstChild;
    [field, result].forEach((node) => node.classList.toggle('is-refused', refused));
    list.querySelectorAll('.hit').forEach((button) => { button.disabled = true; });
    if (refused) { list.tabIndex = 0; return; } // with no button left to stop at, the arrow keys must reach the list itself
    list.removeAttribute('tabindex');
    list.hidden = !findings.length;

    const { policies } = survey(root);
    [total, bar, key].forEach((node) => { node.hidden = !policies; });
    count.textContent = number(findings.length);
    words.textContent = say.found(findings.length, policies, number);
    key.textContent = SEVERITIES.map((level) => [findings.filter((one) => one.severity === level).length, isArabic ? say.levels[level] : level])
      .filter(([n]) => n).map(([n, level]) => `${number(n)} ${level}`).join(' · ');
    bar.replaceChildren(...findings.slice(0, 60).map(({ severity }) => el('i', { class: `is-${severity}` })));
    message.textContent = !policies ? say.empty : findings.length ? '' : say.clean;
    list.replaceChildren(...findings.slice(0, MOST).map(entry), ...(findings.length > MOST ? [el('li', { class: 'bench__more' }, say.more(findings.length - MOST, number))] : []));
    list.scrollTop = 0;
    took = performance.now() - started;
  }

  async function take(picked) {
    if (!picked) return;
    if (picked.size > 8 * 1024 * 1024) { message.textContent = say.large; return; }
    field.value = await picked.text();
    field.scrollTop = 0;
    check();
  }
  // Firefox does not move the mark with the text by itself (index.css).
  if (CSS.supports('-moz-appearance', 'none')) field.addEventListener('scroll', () => field.style.setProperty('--down', `${field.scrollTop}px`));
  field.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(check, took > 80 ? 700 : 200); }); // when the typing stops
  pick.addEventListener('change', check);
  file.addEventListener('change', () => { take(file.files[0]); file.value = ''; });
  field.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  field.addEventListener('drop', (e) => { if (e.dataTransfer.files.length) { e.preventDefault(); take(e.dataTransfer.files[0]); } });
  reset.addEventListener('click', () => { field.value = sample; field.scrollTop = 0; check(); field.focus({ preventScroll: true }); });

  // The first finding is chosen from the start, which shows what the others do when they are pressed.
  calm = true;
  check();
  const first = list.querySelector('.hit:not(:disabled)');
  if (first) first.click();
  calm = still;
}
