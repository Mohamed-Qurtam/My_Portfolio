"""fgt_audit.mjs, the copy that runs in the browser, must find the same as fgt_audit.py.
Both get the same configurations and every finding is compared. Needs Node.js; skipped without it."""
import io
import json
import pathlib
import random
import shutil
import subprocess
import sys
import unittest
from dataclasses import asdict
from unittest import mock

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
import fgt_audit as audit_tool  # noqa: E402
import test_fgt_audit as others  # noqa: E402

RUNNER = """
import { parseConfig, audit } from %s;
let input = '';
for await (const part of process.stdin) input += part;
const same = ({ check, severity, title, where, detail }) => ({ check, severity, title, where, detail });
const run = ([text, roles]) => { try { return audit(parseConfig(text), new Map(Object.entries(roles))).map(same); } catch (error) { return 'refused'; } };
console.log(JSON.stringify(JSON.parse(input).map(run)));
"""


def in_browser(configurations):
    script = RUNNER % json.dumps((HERE.parent / "fgt_audit.mjs").as_uri())
    done = subprocess.run(["node", "--input-type=module", "-e", script], input=json.dumps(configurations),
                          capture_output=True, encoding="utf-8", check=True)
    return json.loads(done.stdout)


def in_python(configurations):
    out = []
    for text, roles in configurations:
        try:
            out.append([asdict(f) for f in audit_tool.audit(audit_tool.parse_config(text), roles)])
        except ValueError:
            out.append("refused")
    return out


def random_configuration(seed):
    """A small firewall of random parts: zones, nested groups, ranges, VDOMs, and now and then a damaged file."""
    pick = random.Random(seed)
    some = lambda items, most=2: pick.sample(items, pick.randint(1, min(most, len(items))))  # noqa: E731
    quoted = lambda items: " ".join(f'"{item}"' for item in items)  # noqa: E731
    ports = ["port1", "port2", "port3", "port4"]
    nets = [f"net{i}" for i in range(6)]
    apps = ["app0", "app1", "app2"]

    def block(path, entries):
        lines = [f"config {path}"]
        for name, settings in entries:
            lines += [f'    edit "{name}"', *(f"        {line}" for line in settings), "    next"]
        return "\n".join([*lines, "end"]) + "\n"

    interfaces = block("system interface", [(name, [
        "set allowaccess " + " ".join(some(["ping", "https", "ssh", "http", "telnet", "snmp"], 4)),
        *([f"set role {pick.choice(['wan', 'lan', 'dmz', 'undefined'])}"] if pick.random() < .9 else [])]) for name in ports])

    def network(_):
        first, bits = f"10.{pick.randint(0, 1)}.{pick.randint(0, 3)}.{pick.randint(0, 255)}", pick.choice([8, 16, 24, 26, 32])
        if pick.random() < .2:
            return ["set type iprange", f"set start-ip 10.0.0.{pick.randint(1, 20)}", f"set end-ip 10.0.{pick.randint(0, 2)}.{pick.randint(21, 250)}"]
        if pick.random() < .1:
            return ["set type fqdn", 'set fqdn "example.com"']
        mask = (2 ** 32 - 1) ^ (2 ** (32 - bits) - 1)
        return [f"set subnet {first} " + ".".join(str(mask >> shift & 255) for shift in (24, 16, 8, 0))]

    def policies():
        entries = []
        for number in range(1, pick.randint(3, 9)):
            service = pick.choice([["ALL"], some(["HTTP", "HTTPS", "SSH", "RDP", "FTP", "TELNET", "DNS", "MS-SQL", "TFTP", "PING", *apps, "bundle"], 3)])
            lines = [f"set srcintf {quoted(some([*ports, 'inside', 'any', 'virtual-wan-link'], 2))}", f"set dstintf {quoted(some([*ports, 'inside', 'any'], 2))}",
                     f"set srcaddr {quoted(pick.choice([['all'], some([*nets, 'group0', 'group1'])]))}",
                     f"set dstaddr {quoted(pick.choice([['all'], some([*nets, 'group0', 'vip-web'])]))}", f"set service {quoted(service)}"]
            options = {f'set name "rule {number} \\"x\\""': .8, "set action accept": .8, "set utm-status enable": .5, 'set ips-sensor "default"': .5,
                       "set logtraffic all": .5, "set logtraffic disable": .1, "set status disable": .1, "set schedule office-hours": .1, 'set groups "staff"': .1,
                       f'append srcaddr "{pick.choice(nets)}"': .1,
                       f"set {pick.choice(['srcaddr-negate', 'dstaddr-negate', 'service-negate', 'internet-service', 'internet-service-src', 'users', 'fsso-groups', 'ztna-status'])} enable": .3}
            entries.append((number, lines + [line for line, chance in options.items() if pick.random() < chance]))
        return block("firewall policy", entries)

    def firewall():
        return "".join([
            block("system zone", [("inside", [f"set interface {quoted(some(ports, 2))}"])]) if pick.random() < .5 else "",
            block("firewall address", [(name, network(name)) for name in nets]),
            block("firewall addrgrp", [("group0", [f"set member {quoted(some(nets, 3))}"]), ("group1", [f"set member {quoted(some([*nets, 'group0', 'group1'], 3))}"])]),
            block("firewall service custom", [(name, [f"set {pick.choice(['tcp', 'udp'])}-portrange " + " ".join(pick.choice(["80", "443:1024-65535", "20-25", "3000-4000", "8080-8090"]) for _ in range(pick.randint(1, 2)))]) for name in apps]),
            block("firewall service group", [("bundle", [f"set member {quoted(some(['HTTPS', 'SSH', *apps], 3))}"])]),
            f"config log setting\n    set fwpolicy-implicit-log {pick.choice(['enable', 'disable'])}\nend\n" if pick.random() < .8 else "",
            policies()])

    if pick.random() < .25:
        text = "config vdom\nedit root\nnext\nedit guest\nnext\nend\nconfig global\n" + interfaces + "end\n" + "".join(
            f"config vdom\nedit {name}\n{firewall()}end\n" for name in ("root", "guest"))
    else:
        text = interfaces + firewall()
    if pick.random() < .08:
        text = pick.choice([text[:pick.randint(1, len(text))], text.replace("443:", "44x:", 1), text.replace("255.255.0", "255.0.255", 1)])
    return pick.choice(["\n", "\r\n"]).join(text.split("\n"))


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class BrowserCopy(unittest.TestCase):
    def compare(self, configurations):
        for (text, roles), wanted, found in zip(configurations, in_python(configurations), in_browser(configurations)):
            self.assertEqual(wanted, found, f"roles {roles}\n{text}")

    def test_same_findings_on_every_configuration_of_the_other_tests(self):
        seen = []
        read, check = audit_tool.parse_config, audit_tool.audit

        def noted_read(text):
            seen.append([text, {}])
            return read(text)

        def noted_check(root, roles=None):
            seen[-1][1] = roles or {}
            return check(root, roles)

        with mock.patch.object(audit_tool, "parse_config", noted_read), mock.patch.object(audit_tool, "audit", noted_check):
            unittest.TextTestRunner(stream=io.StringIO()).run(unittest.defaultTestLoader.loadTestsFromModule(others))
        self.assertGreater(len(seen), 25)
        self.compare(seen)

    def test_same_findings_on_400_random_configurations(self):
        configurations = [[random_configuration(seed), {}] for seed in range(400)]
        found = {finding["check"] for result in in_python(configurations) if result != "refused" for finding in result}
        self.assertEqual(found, set(audit_tool.CHECKS))  # the random firewalls make every kind of mistake
        self.compare(configurations)


if __name__ == "__main__":
    unittest.main()
