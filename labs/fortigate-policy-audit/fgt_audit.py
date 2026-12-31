#!/usr/bin/env python3
"""Audit a FortiGate configuration backup for common firewall policy mistakes.

Reads the text of a FortiOS backup ("show" or "show full-configuration"), checks the
policies and interfaces, and prints what it found. It never connects to a firewall and
never changes anything. Python 3.9 or later, no packages to install.

    python3 fgt_audit.py samples/branch-fw.conf
    python3 fgt_audit.py backup.conf --format json
    python3 fgt_audit.py backup.conf --wan port1 --dmz port3 --fail-on high
"""
from __future__ import annotations

import argparse
import ipaddress
import json
import sys
from dataclasses import asdict, dataclass, field

SEVERITIES = ("low", "medium", "high", "critical")

CHECKS = {
    "FGT01": ("critical", "Policy allows any source, any destination and any service"),
    "FGT02": ("high", "Policy allows every service"),
    "FGT03": ("critical", "Remote access or database port open to the whole internet"),
    "FGT04": ("high", "DMZ may start connections to the internal network"),
    "FGT05": ("high", "Management access enabled on an internet-facing interface"),
    "FGT06": ("medium", "Protocol that sends passwords in clear text is allowed"),
    "FGT07": ("medium", "Internet traffic allowed without security profiles"),
    "FGT08": ("medium", "Policy can never match, an earlier one covers it"),
    "FGT09": ("medium", "Allowed sessions are not fully logged"),
    "FGT10": ("medium", "Traffic dropped by the implicit deny is not logged"),
    "FGT11": ("low", "Disabled policy left in the rule base"),
    "FGT12": ("low", "Policy has no name"),
}

# Ports of the predefined services the checks care about: (protocol, first port, last port).
SERVICES = {
    "HTTP": {("tcp", 80, 80)}, "HTTPS": {("tcp", 443, 443)}, "SSH": {("tcp", 22, 22)},
    "TELNET": {("tcp", 23, 23)}, "FTP": {("tcp", 21, 21)}, "TFTP": {("udp", 69, 69)},
    "RDP": {("tcp", 3389, 3389)}, "VNC": {("tcp", 5900, 5900)}, "SMB": {("tcp", 445, 445)},
    "MS-SQL": {("tcp", 1433, 1434)}, "MYSQL": {("tcp", 3306, 3306)},
    "DNS": {("tcp", 53, 53), ("udp", 53, 53)}, "NTP": {("tcp", 123, 123), ("udp", 123, 123)},
    "SMTP": {("tcp", 25, 25)}, "LDAP": {("tcp", 389, 389), ("udp", 389, 389)},
}
EXPOSED = {22: "SSH", 23: "Telnet", 445: "SMB", 1433: "SQL Server", 3306: "MySQL", 3389: "RDP", 5900: "VNC"}
CLEARTEXT = {("tcp", 21): "FTP", ("tcp", 23): "Telnet", ("udp", 69): "TFTP"}
PROFILES = ("av-profile", "ips-sensor", "webfilter-profile", "application-list", "dnsfilter-profile", "profile-group")


@dataclass
class Finding:
    check: str
    severity: str
    title: str
    where: str
    detail: str


@dataclass
class Node:
    """One `config` or `edit` block: its settings and the blocks inside it."""
    settings: dict[str, list[str]] = field(default_factory=dict)
    blocks: dict[str, "Node"] = field(default_factory=dict)

    def get(self, key: str, default: str = "") -> str:
        values = self.settings.get(key)
        return values[0] if values else default

    def section(self, path: str) -> "Node":
        return self.blocks.get(path, Node())


# ---------- Reading the configuration ----------

def tokenize(line: str) -> list[str]:
    """Split a config line on spaces, keeping "quoted values" together."""
    tokens, current, quoted, started = [], "", False, False
    chars = iter(line)
    for char in chars:
        if char == "\\" and quoted:
            current += next(chars, "")
        elif char == '"':
            quoted, started = not quoted, True
        elif char.isspace() and not quoted:
            if started or current:
                tokens.append(current)
            current, started = "", False
        else:
            current += char
    if started or current:
        tokens.append(current)
    return tokens


def quotes_open(line: str, opened: bool = False) -> bool:
    """True while a quoted value (a certificate, for example) continues on the next line.
    `opened` says that one is open where the line begins."""
    escaped = False
    for char in line:
        if escaped:
            escaped = False
        elif char == "\\":
            escaped = True
        elif char == '"':
            opened = not opened
    return opened


def parse_config(text: str) -> Node:
    root = Node()
    stack = [("root", root)]
    pending: list[str] = []  # the lines of a quoted value that is still open
    for raw in text.splitlines():
        if quotes_open(raw, bool(pending)):
            pending.append(raw)
            continue
        line = "\n".join([*pending, raw]).strip()
        pending = []
        if not line or line.startswith("#"):
            continue
        word, *rest = tokenize(line)
        kind, node = stack[-1]
        if word in ("config", "edit"):
            stack.append((word, node.blocks.setdefault(" ".join(rest), Node())))
        elif word == "next":
            if kind != "edit":
                raise ValueError('"next" without a matching "edit"')
            stack.pop()
        elif word == "end":
            if kind == "edit":  # "end" also closes an open "edit"; VDOM backups are written that way
                stack.pop()
            if stack[-1][0] != "config":
                raise ValueError('"end" without a matching "config"')
            stack.pop()
        elif word == "set" and rest:
            node.settings[rest[0]] = rest[1:]
        elif word == "append" and rest:
            node.settings.setdefault(rest[0], []).extend(rest[1:])
    if len(stack) != 1:
        raise ValueError("the file ends inside an open block, so it is not a complete backup")
    return root


# ---------- Resolving names to addresses, ports and interface roles ----------

class Scope:
    """One VDOM (or the whole firewall when VDOMs are off), with its objects resolved."""

    def __init__(self, name: str, config: Node, shared: Node, roles: dict[str, str]):
        self.name = name
        self.config = config
        self._known: dict[tuple[str, ...], dict] = {}  # answers of addresses() and ports()
        self.interfaces = {**shared.section("system interface").blocks, **config.section("system interface").blocks}
        self.roles = {i: n.get("role", "undefined") for i, n in self.interfaces.items()}
        self.roles["virtual-wan-link"] = "wan"
        self.roles.update(roles)
        for zone, node in config.section("system zone").blocks.items():
            members = {self.roles.get(i, "undefined") for i in node.settings.get("interface", [])}
            self.roles.setdefault(zone, members.pop() if len(members) == 1 else "undefined")

        sdwan = config.section("system sdwan")
        zones: dict[str, set[str]] = {}
        for member in sdwan.section("members").blocks.values():
            zones.setdefault(member.get("zone", "virtual-wan-link"), set()).add(self.roles.get(member.get("interface"), "undefined"))
        for zone, members in zones.items():
            if "wan" in members:  # one way out to the internet is enough
                self.roles[zone] = "wan"

    def policies(self) -> list[tuple[str, Node]]:
        return list(self.config.section("firewall policy").blocks.items())

    def has_role(self, interfaces: list[str], role: str) -> bool:
        if role == "wan" and any(i.lower() == "any" for i in interfaces):
            return True  # "any" includes the internet side
        return any(self.roles.get(i) == role for i in interfaces)

    def _expand(self, names: list[str], section: str, seen: frozenset = frozenset()) -> set[str]:
        groups = self.config.section(section).blocks
        out: set[str] = set()
        for name in names:
            if name in groups and name not in seen:
                out |= self._expand(groups[name].settings.get("member", []), section, seen | {name})
            else:
                out.add(name)
        return out

    def addresses(self, names: list[str]) -> dict[str, tuple[int, int] | None]:
        """Every address object by name, with its first and last IPv4 address when it has one."""
        if (key := ("address", *names)) in self._known:
            return self._known[key]
        objects = self.config.section("firewall address").blocks
        out: dict[str, tuple[int, int] | None] = {}
        for name in self._expand(names, "firewall addrgrp"):
            node = objects.get(name)
            out[name] = None
            if name == "all":
                out[name] = (0, 2 ** 32 - 1)
            elif node and node.settings.get("subnet"):
                net = ipaddress.ip_network("/".join(node.settings["subnet"]), strict=False)
                out[name] = (int(net[0]), int(net[-1]))
            elif node and node.get("type") == "iprange":
                out[name] = (int(ipaddress.ip_address(node.get("start-ip"))), int(ipaddress.ip_address(node.get("end-ip"))))
        self._known[key] = out
        return out

    def ports(self, names: list[str]) -> dict[str, set[tuple[str, int, int]] | None]:
        """Every service by name, with its ports when they are known."""
        if (key := ("service", *names)) in self._known:
            return self._known[key]
        custom = self.config.section("firewall service custom").blocks
        out: dict[str, set[tuple[str, int, int]] | None] = {}
        for name in self._expand(names, "firewall service group"):
            node = custom.get(name)
            ranges = set()
            for proto in ("tcp", "udp"):
                for item in (node.settings.get(f"{proto}-portrange", []) if node else []):
                    first, _, last = item.split(":")[0].partition("-")  # "dst:src", the source part does not matter here
                    ranges.add((proto, as_port(first), as_port(last or first)))
            out[name] = ranges or SERVICES.get(name)
        self._known[key] = out
        return out


def as_port(text: str) -> int:
    if not (text.isascii() and text.isdigit() and int(text) <= 65535):
        raise ValueError(f"'{text}' is not a port")
    return int(text)


def is_any(values: list[str]) -> bool:
    return any(v.lower() in ("all", "any") for v in values)


def opens(ports: dict[str, set[tuple[str, int, int]] | None], proto: str, port: int) -> bool:
    return any(p == proto and first <= port <= last for ranges in ports.values() for p, first, last in ranges or ())


def covers(scope: Scope, earlier: Node, later: Node) -> bool:
    """True when everything the later policy could match is already matched by the earlier one."""
    special = ("groups", "users", "fsso-groups", "internet-service", "internet-service-src",
               "srcaddr-negate", "dstaddr-negate", "service-negate", "ztna-status")
    if any(earlier.get(key, "disable") != "disable" for key in special) or earlier.get("schedule", "always") != "always":
        return False
    if later.get("internet-service", "disable") == "enable":
        return False
    for key in ("srcintf", "dstintf"):
        first, second = earlier.settings.get(key, []), later.settings.get(key, [])
        if not is_any(first) and not (second and set(second) <= set(first)):
            return False
    for key in ("srcaddr", "dstaddr"):
        if later.get(f"{key}-negate", "disable") == "enable":
            return False
        wide, narrow = scope.addresses(earlier.settings.get(key, [])), scope.addresses(later.settings.get(key, []))
        for name, span in narrow.items():
            inside = span and any(w and w[0] <= span[0] and span[1] <= w[1] for w in wide.values())
            if name not in wide and not inside:
                return False
        if not narrow:
            return False
    if later.get("service-negate", "disable") == "enable":
        return False
    if is_any(earlier.settings.get("service", [])):
        return True
    wide_ports, narrow_ports = scope.ports(earlier.settings.get("service", [])), scope.ports(later.settings.get("service", []))
    known = {r for ranges in wide_ports.values() for r in ranges or ()}
    return bool(narrow_ports) and all(
        name in wide_ports or (ranges and all(any(p == q and a <= first and last <= b for q, a, b in known) for p, first, last in ranges))
        for name, ranges in narrow_ports.items())


# ---------- The checks ----------

def audit(root: Node, roles: dict[str, str] | None = None) -> list[Finding]:
    vdoms = {n: b for n, b in root.section("vdom").blocks.items() if b.blocks}
    shared = root.section("global") if vdoms else root
    scopes = [Scope(n, b, shared, roles or {}) for n, b in vdoms.items()] or [Scope("", root, root, roles or {})]
    findings: list[Finding] = []

    def report(check: str, where: str, detail: str) -> None:
        severity, title = CHECKS[check]
        findings.append(Finding(check, severity, title, where, detail))

    for name, node in shared.section("system interface").blocks.items():
        role = (roles or {}).get(name) or node.get("role", "undefined")
        risky = sorted({"http", "https", "ssh", "telnet"} & set(node.settings.get("allowaccess", [])))
        if role == "wan" and risky:
            report("FGT05", f"interface {name}", f"{', '.join(risky)} reachable from the internet side")

    for scope in scopes:
        prefix = f"{scope.name}: " if scope.name else ""
        earlier: list[tuple[str, Node]] = []  # enabled policies so far, in order
        for number, policy in scope.policies():
            where = f"{prefix}policy {number}" + (f" ({policy.get('name')})" if policy.get("name") else "")
            if not policy.get("name"):
                report("FGT12", where, "give it a name that says who needs it and why")
            if policy.get("status", "enable") == "disable":
                report("FGT11", where, "remove it, or note why it must stay")
                continue
            cover = next((n for n, p in earlier if covers(scope, p, policy)), None)
            if cover:
                report("FGT08", where, f"policy {cover} above it already matches all of this traffic")
            earlier.append((number, policy))
            if policy.get("action", "deny") != "accept":
                continue

            src, dst = policy.settings.get("srcintf", []), policy.settings.get("dstintf", [])
            from_any, to_any = is_any(policy.settings.get("srcaddr", [])), is_any(policy.settings.get("dstaddr", []))
            listed_all = is_any(policy.settings.get("service", []))
            negated = policy.get("service-negate", "disable") == "enable"  # everything except the list
            any_service = listed_all and not negated
            ports = scope.ports(policy.settings.get("service", []))

            def allows(proto: str, port: int) -> bool:
                if negated:
                    return not (listed_all or opens(ports, proto, port))
                return opens(ports, proto, port)
            from_wan, to_wan = scope.has_role(src, "wan"), scope.has_role(dst, "wan")

            if any_service and from_any and to_any:
                report("FGT01", where, f"{', '.join(src)} to {', '.join(dst)}, all to all, service ALL")
            elif any_service:
                report("FGT02", where, "list the services it needs instead of ALL")
            elif negated and not listed_all:
                report("FGT02", where, "it allows every service except the listed ones; list the services it needs")
            if from_wan and from_any:
                found = [label for port, label in EXPOSED.items() if any_service or allows("tcp", port)]
                if found:
                    report("FGT03", where, f"{', '.join(found)} open from {', '.join(src)}; use a VPN or limit the source")
            if scope.has_role(src, "dmz") and scope.has_role(dst, "lan"):
                report("FGT04", where, f"{', '.join(src)} to {', '.join(dst)}; a hacked public server could reach office PCs")
            clear = [label for (proto, port), label in CLEARTEXT.items() if allows(proto, port)]
            if clear:
                report("FGT06", where, f"{', '.join(clear)}; use SSH or SFTP")
            if (from_wan or to_wan) and (policy.get("utm-status", "disable") != "enable" or not any(policy.get(p) for p in PROFILES)):
                report("FGT07", where, "no IPS, antivirus, web or application profile is applied")
            log = policy.get("logtraffic", "utm")
            if log != "all":
                report("FGT09", where, "logging is off" if log == "disable" else 'only security events are logged; set logtraffic to "all"')
        if scope.policies() and scope.config.section("log setting").get("fwpolicy-implicit-log", "disable") != "enable":
            report("FGT10", f"{prefix}log setting", "scans and blocked attempts leave no trace; enable fwpolicy-implicit-log")

    findings.sort(key=lambda f: (-SEVERITIES.index(f.severity), f.check))
    return findings


# ---------- Output ----------

def printable(text: str) -> str:
    """Names come from the file: control characters must not reach the terminal as they are."""
    return "".join(c if c.isprintable() else repr(c)[1:-1] for c in text)


def as_text(findings: list[Finding], source: str) -> str:
    totals = {s: sum(f.severity == s for f in findings) for s in reversed(SEVERITIES)}
    lines = [f"{source}: {len(findings)} findings (" + ", ".join(f"{n} {s}" for s, n in totals.items()) + ")", ""]
    for f in findings:
        lines += [f"{f.severity.upper():<9}{f.check}  {f.title}", printable(f"{'':<16} {f.where}: {f.detail}")]
    return "\n".join(lines).rstrip()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Audit a FortiGate configuration backup.")
    parser.add_argument("config", nargs="?", help="configuration backup file")
    parser.add_argument("--format", choices=("text", "json"), default="text")
    parser.add_argument("--fail-on", choices=SEVERITIES, help="exit with 1 if a finding is this severe or worse")
    parser.add_argument("--list-checks", action="store_true", help="print every check and stop")
    for role in ("wan", "lan", "dmz"):
        parser.add_argument(f"--{role}", action="append", default=[], metavar="INTERFACE", help=f"treat this interface as {role}")
    args = parser.parse_args(argv)

    if args.list_checks:
        print("\n".join(f"{check}  {severity:<9}{title}" for check, (severity, title) in CHECKS.items()))
        return 0
    if not args.config:
        parser.error("give a configuration backup file")
    roles = {name: role for role in ("wan", "lan", "dmz") for name in getattr(args, role)}
    try:
        with open(args.config, encoding="utf-8", errors="replace") as handle:
            findings = audit(parse_config(handle.read()), roles)
    except RecursionError:
        print(f"{args.config}: groups are nested too deeply", file=sys.stderr)
        return 2
    except (OSError, ValueError) as error:  # not readable, cut off, or an address or port that is none
        print(f"{args.config}: {error}", file=sys.stderr)
        return 2
    print(json.dumps([asdict(f) for f in findings], indent=2) if args.format == "json" else as_text(findings, args.config))
    if args.fail_on and any(SEVERITIES.index(f.severity) >= SEVERITIES.index(args.fail_on) for f in findings):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
