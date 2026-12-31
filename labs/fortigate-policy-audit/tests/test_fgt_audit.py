"""Run from the project folder: python3 -m unittest discover -s tests"""
import contextlib
import io
import json
import pathlib
import sys
import tempfile
import unittest

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import fgt_audit as audit_tool  # noqa: E402

SAMPLE = HERE.parent / "samples" / "branch-fw.conf"

BASE = """
config system interface
    edit "wan1"
        set role wan
        set allowaccess ping
    next
    edit "lan1"
        set role lan
        set allowaccess ping https ssh
    next
    edit "dmz1"
        set role dmz
    next
end
config firewall address
    edit "lan-net"
        set subnet 10.0.0.0 255.255.0.0
    next
    edit "one-pc"
        set subnet 10.0.5.9 255.255.255.255
    next
    edit "pool"
        set type iprange
        set start-ip 10.0.5.1
        set end-ip 10.0.5.20
    next
end
config log setting
    set fwpolicy-implicit-log enable
end
"""
GOOD = dict(name="ok", srcintf="lan1", dstintf="wan1", action="accept", srcaddr="lan-net", dstaddr="all", schedule="always",
            service="HTTPS", **{"utm-status": "enable", "ips-sensor": "default", "logtraffic": "all"})


def policy(number, **changes):
    settings = {**GOOD, **{k.replace("_", "-"): v for k, v in changes.items()}}
    lines = [f"        set {k} " + " ".join(f'"{x}"' for x in str(v).split()) for k, v in settings.items() if v is not None]
    return "\n".join([f"    edit {number}", *lines, "    next"])


def run(*policies, base=BASE, roles=None):
    text = base + "config firewall policy\n" + "\n".join(policies) + "\nend\n"
    return audit_tool.audit(audit_tool.parse_config(text), roles)


def ids(findings):
    return sorted({f.check for f in findings})


class Checks(unittest.TestCase):
    def test_a_careful_policy_has_no_findings(self):
        self.assertEqual(run(policy(1)), [])

    def test_any_any_any(self):
        self.assertIn("FGT01", ids(run(policy(1, srcaddr="all", service="ALL"))))

    def test_every_service(self):
        self.assertEqual(ids(run(policy(1, service="ALL"))), ["FGT02"])

    def test_remote_access_from_the_internet(self):
        found = run(policy(1, srcintf="wan1", dstintf="dmz1", srcaddr="all", dstaddr="one-pc", service="RDP SSH"))
        self.assertEqual(ids(found), ["FGT03"])
        self.assertIn("SSH, RDP", found[0].detail)

    def test_remote_access_from_one_partner_is_accepted(self):
        self.assertEqual(run(policy(1, srcintf="wan1", dstintf="dmz1", srcaddr="one-pc", dstaddr="one-pc", service="SSH")), [])

    def test_custom_service_range_that_hides_rdp(self):
        custom = 'config firewall service custom\n    edit "apps"\n        set tcp-portrange 3000-4000\n    next\nend\n'
        self.assertIn("FGT03", ids(run(policy(1, srcintf="wan1", dstintf="dmz1", srcaddr="all", dstaddr="one-pc", service="apps"), base=BASE + custom)))

    def test_dmz_to_lan(self):
        self.assertEqual(ids(run(policy(1, srcintf="dmz1", dstintf="lan1", dstaddr="one-pc"))), ["FGT04"])

    def test_management_on_the_internet_side(self):
        self.assertEqual(ids(run(policy(1), base=BASE.replace("set allowaccess ping\n", "set allowaccess ping https\n"))), ["FGT05"])

    def test_clear_text_inside_a_service_group(self):
        group = 'config firewall service group\n    edit "old"\n        set member "TELNET" "HTTPS"\n    next\nend\n'
        self.assertEqual(ids(run(policy(1, service="old"), base=BASE + group)), ["FGT06"])

    def test_no_security_profiles(self):
        self.assertEqual(ids(run(policy(1, utm_status=None))), ["FGT07"])

    def test_logging_default_is_not_enough(self):
        self.assertEqual(ids(run(policy(1, logtraffic=None))), ["FGT09"])

    def test_implicit_deny_not_logged(self):
        self.assertEqual(ids(run(policy(1), base=BASE.replace("implicit-log enable", "implicit-log disable"))), ["FGT10"])

    def test_disabled_and_unnamed(self):
        self.assertEqual(ids(run(policy(1), policy(2, name=None, status="disable"))), ["FGT11", "FGT12"])


class Shadowing(unittest.TestCase):
    def shadowed(self, *policies):
        return [f.where for f in run(*policies) if f.check == "FGT08"]

    def test_smaller_subnet_below_a_larger_one(self):
        self.assertEqual(self.shadowed(policy(1), policy(2, name="late", srcaddr="one-pc")), ["policy 2 (late)"])

    def test_address_range_inside_a_subnet(self):
        self.assertEqual(len(self.shadowed(policy(1), policy(2, srcaddr="pool"))), 1)

    def test_deny_below_a_wider_accept(self):
        self.assertEqual(len(self.shadowed(policy(1, service="ALL"), policy(2, action="deny", srcaddr="one-pc", service="HTTP"))), 1)

    def test_not_shadowed(self):
        cases = {
            "exception above the general rule": [policy(1, srcaddr="one-pc"), policy(2)],
            "other service": [policy(1), policy(2, service="SSH")],
            "other interface": [policy(1), policy(2, srcintf="dmz1")],
            "first policy only for some users": [policy(1, groups="staff"), policy(2)],
            "first policy only in office hours": [policy(1, schedule="office-hours"), policy(2)],
            "first policy disabled": [policy(1, status="disable"), policy(2)],
            "first policy matches everything except": [policy(1, srcaddr_negate="enable"), policy(2)],
        }
        for name, policies in cases.items():
            with self.subTest(name):
                self.assertEqual(self.shadowed(*policies), [])


class Parsing(unittest.TestCase):
    def test_certificate_over_several_lines(self):
        cert = 'config vpn certificate local\n    edit "x"\n        set private-key "-----BEGIN\nconfig nothing\nend\n-----END"\n    next\nend\n'
        self.assertEqual(run(policy(1), base=cert + BASE), [])

    def test_escaped_quote_in_a_name(self):
        node = audit_tool.parse_config('config a\n    edit 1\n        set name "the \\"old\\" rule"\n    next\nend\n')
        self.assertEqual(node.section("a").section("1").get("name"), 'the "old" rule')

    def test_cut_off_file_is_refused(self):
        with self.assertRaises(ValueError):
            audit_tool.parse_config("config firewall policy\n    edit 1\n")

    def test_open_quote_in_a_long_file_is_refused_at_once(self):
        with self.assertRaises(ValueError):  # reading the open value again with every line took 15 seconds
            audit_tool.parse_config('config x\n set y "\n' + " set a b\n" * 20000)

    def test_vdoms(self):
        text = ('config vdom\nedit root\nnext\nedit guest\nnext\nend\n'
                'config global\nconfig system interface\nedit "wan1"\nset role wan\nset allowaccess ssh\nnext\n'
                'edit "lan1"\nset role lan\nnext\nend\nend\n'
                'config vdom\nedit guest\nconfig log setting\nset fwpolicy-implicit-log enable\nend\nconfig firewall policy\n'
                + policy(7, service="ALL", srcaddr="staff") + "\nend\nend\n")
        found = audit_tool.audit(audit_tool.parse_config(text))
        self.assertEqual([(f.check, f.where) for f in found], [("FGT02", "guest: policy 7 (ok)"), ("FGT05", "interface wan1")])

    def test_zone_takes_the_role_of_its_members(self):
        zone = 'config system zone\n    edit "servers"\n        set interface "dmz1"\n    next\nend\n'
        self.assertEqual(ids(run(policy(1, srcintf="servers", dstintf="lan1", dstaddr="one-pc"), base=BASE + zone)), ["FGT04"])

    def test_roles_from_the_command_line(self):
        self.assertIn("FGT04", ids(run(policy(1, srcintf="port9", dstintf="lan1", dstaddr="one-pc"), roles={"port9": "dmz"})))


class CommandLine(unittest.TestCase):
    def call(self, *args):
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            return audit_tool.main(list(args)), out.getvalue()

    def test_sample_finds_what_the_readme_says(self):
        code, out = self.call(str(SAMPLE), "--format", "json")
        self.assertEqual(code, 0)
        self.assertEqual([f["check"] for f in json.loads(out)],
                         ["FGT03", "FGT02", "FGT04", "FGT05", "FGT06", "FGT07", "FGT07", "FGT08", "FGT09", "FGT10", "FGT11", "FGT12"])

    def test_exit_codes(self):
        self.assertEqual(self.call(str(SAMPLE), "--fail-on", "critical")[0], 1)
        self.assertEqual(self.call(str(HERE / "missing.conf"))[0], 2)

    def test_damaged_port_is_refused_with_a_message(self):
        custom = 'config firewall service custom\n    edit "apps"\n        set tcp-portrange 80x\n    next\nend\n'
        with tempfile.TemporaryDirectory() as folder:
            file = pathlib.Path(folder) / "damaged.conf"
            file.write_text(custom + "config firewall policy\n" + policy(1, service="apps") + "\nend\n", encoding="utf-8")
            code, out = self.call(str(file), "--fail-on", "low")
        self.assertEqual(code, 2)  # not 1: a pipeline would read that as findings
        self.assertIn("'80x' is not a port", out)


import fgt_audit  # noqa: E402


class Reach(unittest.TestCase):
    """RDP to everybody, reached through ways that hide the internet side."""

    def found(self, source, extra="", service="RDP", options=""):
        text = f"""config system interface
edit "wan1"
set role wan
next
end
{extra}config firewall policy
edit 1
set name "x"
set srcintf "{source}"
set dstintf "port2"
set srcaddr "all"
set dstaddr "all"
set service "{service}"
set action accept
{options}next
end
"""
        return {f.check for f in fgt_audit.audit(fgt_audit.parse_config(text))}

    def test_any_interface(self):
        self.assertIn("FGT03", self.found("any"))

    def test_sdwan_zone(self):
        sdwan = 'config system sdwan\nconfig members\nedit 1\nset interface "wan1"\nset zone "out"\nnext\nend\nend\n'
        self.assertIn("FGT03", self.found("out", sdwan))

    def test_negated_services(self):
        found = self.found("wan1", service="HTTPS", options="set service-negate enable\n")
        self.assertLessEqual({"FGT02", "FGT03", "FGT06"}, found)

    def test_port_out_of_range(self):
        custom = 'config firewall service custom\nedit "bad"\nset tcp-portrange 99999\nnext\nend\n'
        with self.assertRaises(ValueError):
            self.found("wan1", custom, service="bad")

    def test_control_characters_are_shown_not_sent(self):
        finding = fgt_audit.Finding("FGT12", "low", "t", "policy 1 (\x1b[2J)", "d")
        self.assertNotIn("\x1b", fgt_audit.as_text([finding], "f"))

if __name__ == "__main__":
    unittest.main()
