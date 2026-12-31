// The audit for the browser: the same checks as fgt_audit.py, in the same order. It only reads the
// text it is given and makes no requests. tests/test_browser_copy.py runs both on the same
// configurations and compares every finding.
//
//     import { parseConfig, audit } from './fgt_audit.mjs';
//     const findings = audit(parseConfig(text), new Map([['port1', 'wan']]));
//
// A finding has the fields of the Python tool (check, severity, title, where, detail) and three more
// for a page: `lines` (first and last line of the block it is about), `place` and `facts` (the parts
// of `where` and `detail`, for a text in another language).

export const SEVERITIES = ['critical', 'high', 'medium', 'low'];

export const CHECKS = {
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

// Ports of the predefined services the checks care about: [protocol, first port, last port].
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

/** One `config` or `edit` block: its settings and the blocks inside it. */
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

/* ---------- Reading the configuration ---------- */

const SPACE = /[\s\x1c-\x1f\x85]/;
const strip = (text) => text.replace(/^[\s\x1c-\x1f\x85]+|[\s\x1c-\x1f\x85]+$/g, '');

/** Splits a config line on spaces, keeping "quoted values" together. */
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

/** True while a quoted value (a certificate, for example) continues on the next line. `opened` says
    that one is open where the line begins. */
function quotesOpen(line, opened) {
  let escaped = false;
  for (const char of line) {
    if (escaped) escaped = false;
    else if (char === '\\') escaped = true;
    else if (char === '"') opened = !opened;
  }
  return opened;
}

// What is wrong with a file that cannot be checked. {v} is the text that caused it.
const REFUSED = {
  next: '"next" without a matching "edit"',
  end: '"end" without a matching "config"',
  open: 'the file ends inside an open block, so it is not a complete backup',
  address: "'{v}' is not an IPv4 address",
  subnet: "'{v}' is not a subnet",
  mask: "'{v}' is not a netmask",
  port: "'{v}' is not a port"
};
/** The error also carries its `reason`, `value` and `line`, for a page in another language. */
function refuse(reason, { value = '', line = 0 } = {}) {
  throw Object.assign(new Error(REFUSED[reason].replace('{v}', () => value)), { reason, value, line });
}
/** Works on one setting of a block. A wrong address or port is then reported with its line. */
function read(node, key, work) {
  try { return work(node.list(key)); } catch (error) { error.line = error.line || node.at[key] || node.lines[0]; throw error; }
}

export function parseConfig(text) {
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

/* ---------- Resolving names to addresses, ports and interface roles ---------- */

/** The number behind 10.0.10.25. */
function ipv4(text) {
  const parts = text.split('.');
  if (parts.length !== 4 || !parts.every((part) => /^(?:0|[1-9]\d{0,2})$/.test(part) && part < 256)) refuse('address', { value: text });
  return parts.reduce((sum, part) => sum * 256 + Number(part), 0);
}

/** First and last address of a subnet, written as address and netmask. */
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

/** One VDOM (or the whole firewall when VDOMs are off), with its objects resolved. */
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
      // One way out to the internet is enough.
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

  /** The answer for a list of names. Policies ask for the same lists again and again. */
  once(kind, names, work) {
    const key = [kind, ...names].join('\0');
    if (!this.known.has(key)) this.known.set(key, work());
    return this.known.get(key);
  }

  /** Every address object by name, with its first and last IPv4 address when it has one. */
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

  /** Every service by name, with its ports when they are known. */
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

/** True when everything the later policy could match is already matched by the earlier one. */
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

/* ---------- The checks ---------- */

/** `roles`: a Map from interface to wan, lan or dmz, for configurations that do not say it. */
export function audit(root, roles = new Map()) {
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

/** What a page has to know besides the findings: how many policies there are, and, when no interface
    faces the internet, the interfaces to choose from. Without one, FGT03, FGT05 and FGT07 find nothing. */
export function survey(root) {
  const vdoms = [...root.section('vdom').blocks].filter(([, node]) => node.blocks.size);
  const parts = vdoms.length ? [root.section('global'), ...vdoms.map(([, node]) => node)] : [root];
  const policies = parts.flatMap((part) => [...part.section('firewall policy').blocks.values()]);
  const interfaces = parts.flatMap((part) => [...part.section('system interface').blocks]);
  const used = new Set(policies.flatMap((policy) => [...policy.list('srcintf'), ...policy.list('dstintf')]));
  const faces = used.has('virtual-wan-link') || interfaces.some(([, node]) => node.get('role') === 'wan');
  return { policies: policies.length, unclear: faces ? [] : [...used].filter((id) => id !== 'any') };
}
