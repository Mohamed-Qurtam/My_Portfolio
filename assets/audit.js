const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const CHECKS = {
FGT01: ['critical', 'Policy allows any source, any destination and any service'],
FGT02: ['high', 'Policy allows every service'],
FGT03: ['critical', 'Remote access or database port open to the whole internet'],
FGT04: ['high', 'DMZ may start connections to the internal network'],
FGT05: ['high', 'Management access enabled on an internet-facing interface'],
FGT06: ['medium', 'Protocol that sends passwords in clear text is allowed'],
FGT07: ['medium', 'Internet traffic allowed without security profiles'],
FGT08: ['medium', 'Policy can never match, an earlier one covers it'],
FGT09: ['medium', 'Allowed sessions are not fully logged'],
FGT10: ['medium', 'Traffic dropped by the implicit deny is not logged'],
FGT11: ['low', 'Disabled policy left in the rule base'],
FGT12: ['low', 'Policy has no name']
};
const both = (port) => [['tcp', port, port], ['udp', port, port]];
const SERVICES = new Map(Object.entries({
HTTP: [['tcp', 80, 80]], HTTPS: [['tcp', 443, 443]], SSH: [['tcp', 22, 22]],
TELNET: [['tcp', 23, 23]], FTP: [['tcp', 21, 21]], TFTP: [['udp', 69, 69]],
RDP: [['tcp', 3389, 3389]], VNC: [['tcp', 5900, 5900]], SMB: [['tcp', 445, 445]],
'MS-SQL': [['tcp', 1433, 1434]], MYSQL: [['tcp', 3306, 3306]],
DNS: both(53), NTP: both(123), SMTP: [['tcp', 25, 25]], LDAP: both(389)
}));
const EXPOSED = [[22, 'SSH'], [23, 'Telnet'], [445, 'SMB'], [1433, 'SQL Server'], [3306, 'MySQL'], [3389, 'RDP'], [5900, 'VNC']];
const CLEARTEXT = [['tcp', 21, 'FTP'], ['tcp', 23, 'Telnet'], ['udp', 69, 'TFTP']];
const PROFILES = ['av-profile', 'ips-sensor', 'webfilter-profile', 'application-list', 'dnsfilter-profile', 'profile-group'];
class Node {
constructor(line = 0) {
this.settings = new Map(); // not plain objects: they would sort policy numbers
this.blocks = new Map();
this.lines = [line, line];
this.at = {}; // the line of each setting
}
list(key) { return this.settings.get(key) || []; }
get(key, otherwise = '') { const values = this.list(key); return values.length ? values[0] : otherwise; }
section(path) { return this.blocks.get(path) || new Node(); }
}
const SPACE = /[\s\x1c-\x1f\x85]/;
const strip = (text) => text.replace(/^[\s\x1c-\x1f\x85]+|[\s\x1c-\x1f\x85]+$/g, '');
function tokenize(line) {
const tokens = [];
let current = '', quoted = false, started = false;
for (let i = 0; i < line.length; i++) {
const char = line[i];
if (char === '\\' && quoted) current += line[++i] || '';
else if (char === '"') { quoted = !quoted; started = true; }
else if (!quoted && SPACE.test(char)) {
if (started || current) tokens.push(current);
current = ''; started = false;
} else current += char;
}
if (started || current) tokens.push(current);
return tokens;
}
function quotesOpen(line, opened) {
let escaped = false;
for (const char of line) {
if (escaped) escaped = false;
else if (char === '\\') escaped = true;
else if (char === '"') opened = !opened;
}
return opened;
}
const REFUSED = {
next: '"next" without a matching "edit"',
end: '"end" without a matching "config"',
open: 'the file ends inside an open block, so it is not a complete backup',
address: "'{v}' is not an IPv4 address",
subnet: "'{v}' is not a subnet",
mask: "'{v}' is not a netmask",
port: "'{v}' is not a port"
};
function refuse(reason, { value = '', line = 0 } = {}) {
throw Object.assign(new Error(REFUSED[reason].replace('{v}', () => value)), { reason, value, line });
}
function read(node, key, work) {
try { return work(node.list(key)); } catch (error) { error.line = error.line || node.at[key] || node.lines[0]; throw error; }
}
function parseConfig(text) {
const root = new Node();
const stack = [['root', root]];
let pending = []; // the lines of a quoted value that is still open
const rows = text.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/);
rows.forEach((raw, index) => {
if (quotesOpen(raw, pending.length > 0)) { pending.push(raw); return; }
const line = strip([...pending, raw].join('\n')), at = index + 1;
pending = [];
if (!line || line.startsWith('#')) return;
const [word, ...rest] = tokenize(line);
const [kind, node] = stack[stack.length - 1];
if (word === 'config' || word === 'edit') {
const name = rest.join(' ');
if (!node.blocks.has(name)) node.blocks.set(name, new Node(at));
stack.push([word, node.blocks.get(name)]);
} else if (word === 'next') {
if (kind !== 'edit') refuse('next', { line: at });
node.lines[1] = at;
stack.pop();
} else if (word === 'end') {
if (kind === 'edit') { node.lines[1] = at; stack.pop(); } // "end" also closes an open "edit"; VDOM backups are written that way
const [outer, block] = stack[stack.length - 1];
if (outer !== 'config') refuse('end', { line: at });
block.lines[1] = at;
stack.pop();
} else if (word === 'set' && rest.length) {
node.settings.set(rest[0], rest.slice(1));
node.at[rest[0]] = at;
} else if (word === 'append' && rest.length) {
if (!node.settings.has(rest[0])) node.settings.set(rest[0], []);
node.settings.get(rest[0]).push(...rest.slice(1));
}
});
if (stack.length !== 1) refuse('open', { line: stack[stack.length - 1][1].lines[0] });
return root;
}
function ipv4(text) {
const parts = text.split('.');
if (parts.length !== 4 || !parts.every((part) => /^(?:0|[1-9]\d{0,2})$/.test(part) && part < 256)) refuse('address', { value: text });
return parts.reduce((sum, part) => sum * 256 + Number(part), 0);
}
function network(words) {
const [address, mask = '32', ...more] = words.join('/').split('/');
if (more.length) refuse('subnet', { value: words.join(' ') });
let size = 0;
if (/^\d+$/.test(mask) && mask <= 32) size = 2 ** (32 - mask);
else {
const bits = ipv4(mask), power = (n) => (n & (n - 1)) === 0; // a netmask is ones and then zeros
if (power(2 ** 32 - bits)) size = 2 ** 32 - bits;
else if (power(bits + 1)) size = bits + 1; // written the other way round: 0.0.0.255
else refuse('mask', { value: mask });
}
const first = Math.floor(ipv4(address) / size) * size;
return [first, first + size - 1];
}
class Scope {
constructor(name, config, shared, roles) {
this.name = name;
this.config = config;
this.known = new Map(); // answers of addresses() and ports()
const interfaces = new Map([...shared.section('system interface').blocks, ...config.section('system interface').blocks]);
this.roles = new Map([...interfaces].map(([id, node]) => [id, node.get('role', 'undefined')]));
this.roles.set('virtual-wan-link', 'wan');
roles.forEach((role, id) => this.roles.set(id, role));
for (const [zone, node] of config.section('system zone').blocks) {
const members = new Set(node.list('interface').map((id) => this.roles.get(id) || 'undefined'));
if (!this.roles.has(zone)) this.roles.set(zone, members.size === 1 ? [...members][0] : 'undefined');
}
for (const member of config.section('system sdwan').section('members').blocks.values()) {
if (this.roles.get(member.get('interface')) === 'wan') this.roles.set(member.get('zone', 'virtual-wan-link'), 'wan');
}
}
policies() { return [...this.config.section('firewall policy').blocks]; }
hasRole(interfaces, role) { // "any" includes the internet side
return interfaces.some((id) => (role === 'wan' && id.toLowerCase() === 'any') || this.roles.get(id) === role);
}
expand(names, section, seen = []) {
const groups = this.config.section(section).blocks;
const out = new Set();
for (const name of names) {
if (groups.has(name) && !seen.includes(name)) this.expand(groups.get(name).list('member'), section, [...seen, name]).forEach((inner) => out.add(inner));
else out.add(name);
}
return out;
}
once(kind, names, work) {
const key = [kind, ...names].join('\0');
if (!this.known.has(key)) this.known.set(key, work());
return this.known.get(key);
}
addresses(names) { return this.once('address', names, () => this.findAddresses(names)); }
findAddresses(names) {
const objects = this.config.section('firewall address').blocks;
const out = new Map();
for (const name of this.expand(names, 'firewall addrgrp')) {
const node = objects.get(name);
let span = null;
if (name === 'all') span = [0, 2 ** 32 - 1];
else if (node && node.list('subnet').length) span = read(node, 'subnet', network);
else if (node && node.get('type') === 'iprange') span = ['start-ip', 'end-ip'].map((key) => read(node, key, ([ip = '']) => ipv4(ip)));
out.set(name, span);
}
return out;
}
ports(names) { return this.once('service', names, () => this.findPorts(names)); }
findPorts(names) {
const custom = this.config.section('firewall service custom').blocks;
const out = new Map();
const port = (text) => (/^\d+$/.test(text) && Number(text) <= 65535 ? Number(text) : refuse('port', { value: text }));
for (const name of this.expand(names, 'firewall service group')) {
const node = custom.get(name), ranges = [];
if (node) ['tcp', 'udp'].forEach((proto) => read(node, `${proto}-portrange`, (items) => items.forEach((item) => {
const [first, last] = item.split(':')[0].split(/-(.*)/); // "dst:src", the source part does not matter here
ranges.push([proto, port(first), port(last || first)]);
})));
out.set(name, ranges.length ? ranges : SERVICES.get(name) || null);
}
return out;
}
}
const isAny = (values) => values.some((value) => ['all', 'any'].includes(value.toLowerCase()));
const known = (ports) => [...ports.values()].flatMap((ranges) => ranges || []);
const opens = (ports, proto, port) => known(ports).some(([p, first, last]) => p === proto && first <= port && port <= last);
function covers(scope, earlier, later) {
const special = ['groups', 'users', 'fsso-groups', 'internet-service', 'internet-service-src',
'srcaddr-negate', 'dstaddr-negate', 'service-negate', 'ztna-status'];
if (special.some((key) => earlier.get(key, 'disable') !== 'disable') || earlier.get('schedule', 'always') !== 'always') return false;
if (later.get('internet-service', 'disable') === 'enable') return false;
for (const key of ['srcintf', 'dstintf']) {
const first = earlier.list(key), second = later.list(key);
if (!isAny(first) && !(second.length && second.every((id) => first.includes(id)))) return false;
}
for (const key of ['srcaddr', 'dstaddr']) {
if (later.get(`${key}-negate`, 'disable') === 'enable') return false;
const wide = scope.addresses(earlier.list(key)), narrow = scope.addresses(later.list(key));
for (const [name, span] of narrow) {
const inside = span && [...wide.values()].some((w) => w && w[0] <= span[0] && span[1] <= w[1]);
if (!wide.has(name) && !inside) return false;
}
if (!narrow.size) return false;
}
if (later.get('service-negate', 'disable') === 'enable') return false;
if (isAny(earlier.list('service'))) return true;
const wide = scope.ports(earlier.list('service')), narrow = scope.ports(later.list('service'));
const open = known(wide);
return narrow.size > 0 && [...narrow].every(([name, ranges]) => wide.has(name)
|| (ranges && ranges.every(([p, first, last]) => open.some(([q, a, b]) => p === q && a <= first && last <= b))));
}
function audit(root, roles = new Map()) {
const vdoms = [...root.section('vdom').blocks].filter(([, node]) => node.blocks.size);
const shared = vdoms.length ? root.section('global') : root;
const scopes = vdoms.length ? vdoms.map(([name, node]) => new Scope(name, node, shared, roles)) : [new Scope('', root, root, roles)];
const findings = [];
function report(check, node, place, detail, facts = {}) {
const [severity, title] = CHECKS[check];
const prefix = place.vdom ? `${place.vdom}: ` : '';
const where = place.interface !== undefined ? `interface ${place.interface}`
: place.policy !== undefined ? `${prefix}policy ${place.policy}${place.name ? ` (${place.name})` : ''}` : `${prefix}log setting`;
findings.push({ check, severity, title, where, detail, lines: node.lines, place, facts });
}
for (const [name, node] of shared.section('system interface').blocks) {
const role = roles.get(name) || node.get('role', 'undefined');
const risky = ['http', 'https', 'ssh', 'telnet'].filter((way) => node.list('allowaccess').includes(way));
if (role === 'wan' && risky.length) report('FGT05', node, { interface: name }, `${risky.join(', ')} reachable from the internet side`, { risky });
}
for (const scope of scopes) {
const earlier = []; // enabled policies so far, in order
for (const [number, policy] of scope.policies()) {
const place = { vdom: scope.name, policy: number, name: policy.get('name') };
const tell = (check, detail, facts) => report(check, policy, place, detail, facts);
if (!policy.get('name')) tell('FGT12', 'give it a name that says who needs it and why');
if (policy.get('status', 'enable') === 'disable') {
tell('FGT11', 'remove it, or note why it must stay');
continue;
}
const cover = earlier.find(([, other]) => covers(scope, other, policy));
if (cover && cover[0]) tell('FGT08', `policy ${cover[0]} above it already matches all of this traffic`, { cover: cover[0] });
earlier.push([number, policy]);
if (policy.get('action', 'deny') !== 'accept') continue;
const src = policy.list('srcintf'), dst = policy.list('dstintf'), services = policy.list('service');
const fromAny = isAny(policy.list('srcaddr')), toAny = isAny(policy.list('dstaddr'));
const listedAll = isAny(services), negated = policy.get('service-negate', 'disable') === 'enable'; // everything except the list
const anyService = listedAll && !negated;
const ports = scope.ports(services);
const allows = (proto, port) => (negated ? !(listedAll || opens(ports, proto, port)) : opens(ports, proto, port));
const fromWan = scope.hasRole(src, 'wan'), toWan = scope.hasRole(dst, 'wan');
const [from, to] = [src.join(', '), dst.join(', ')];
if (anyService && fromAny && toAny) tell('FGT01', `${from} to ${to}, all to all, service ALL`, { from, to });
else if (anyService) tell('FGT02', 'list the services it needs instead of ALL');
else if (negated && !listedAll) tell('FGT02', 'it allows every service except the listed ones; list the services it needs');
if (fromWan && fromAny) {
const found = EXPOSED.filter(([port]) => anyService || allows('tcp', port)).map(([, label]) => label);
if (found.length) tell('FGT03', `${found.join(', ')} open from ${from}; use a VPN or limit the source`, { found, from });
}
if (scope.hasRole(src, 'dmz') && scope.hasRole(dst, 'lan')) tell('FGT04', `${from} to ${to}; a hacked public server could reach office PCs`, { from, to });
const clear = CLEARTEXT.filter(([proto, port]) => allows(proto, port)).map(([, , label]) => label);
if (clear.length) tell('FGT06', `${clear.join(', ')}; use SSH or SFTP`, { clear });
if ((fromWan || toWan) && (policy.get('utm-status', 'disable') !== 'enable' || !PROFILES.some((key) => policy.get(key)))) tell('FGT07', 'no IPS, antivirus, web or application profile is applied');
const log = policy.get('logtraffic', 'utm');
if (log !== 'all') tell('FGT09', log === 'disable' ? 'logging is off' : 'only security events are logged; set logtraffic to "all"', { off: log === 'disable' });
}
const setting = scope.config.section('log setting');
if (scope.policies().length && setting.get('fwpolicy-implicit-log', 'disable') !== 'enable') {
report('FGT10', setting, { vdom: scope.name }, 'scans and blocked attempts leave no trace; enable fwpolicy-implicit-log');
}
}
return findings.sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || (a.check < b.check ? -1 : a.check > b.check ? 1 : 0));
}
function survey(root) {
const vdoms = [...root.section('vdom').blocks].filter(([, node]) => node.blocks.size);
const parts = vdoms.length ? [root.section('global'), ...vdoms.map(([, node]) => node)] : [root];
const policies = parts.flatMap((part) => [...part.section('firewall policy').blocks.values()]);
const interfaces = parts.flatMap((part) => [...part.section('system interface').blocks]);
const used = new Set(policies.flatMap((policy) => [...policy.list('srcintf'), ...policy.list('dstintf')]));
const faces = used.has('virtual-wan-link') || interfaces.some(([, node]) => node.get('role') === 'wan');
return { policies: policies.length, unclear: faces ? [] : [...used].filter((id) => id !== 'any') };
}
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
function mark([first, last], show = true) {
const all = field.value.split('\n').length, style = getComputedStyle(field), room = parseFloat(style.paddingTop);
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
function ask(names) {
question.hidden = !names.length;
if (names.join('\n') === asked) return;
asked = names.join('\n');
pick.replaceChildren(el('option', { value: '' }, say.none), ...names.map((name) => el('option', { value: name }, name)));
}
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
if (CSS.supports('-moz-appearance', 'none')) field.addEventListener('scroll', () => field.style.setProperty('--down', `${field.scrollTop}px`));
field.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(check, took > 80 ? 700 : 200); }); // when the typing stops
pick.addEventListener('change', check);
file.addEventListener('change', () => { take(file.files[0]); file.value = ''; });
field.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
field.addEventListener('drop', (e) => { if (e.dataTransfer.files.length) { e.preventDefault(); take(e.dataTransfer.files[0]); } });
reset.addEventListener('click', () => { field.value = sample; field.scrollTop = 0; check(); field.focus({ preventScroll: true }); });
calm = true;
check();
const first = list.querySelector('.hit:not(:disabled)');
if (first) first.click();
calm = still;
}
