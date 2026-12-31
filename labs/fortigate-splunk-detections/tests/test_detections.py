"""Run from the project folder: python3 -m unittest discover -s tests"""
import pathlib
import re
import subprocess
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import detections  # noqa: E402
import generate_logs  # noqa: E402

TECHNIQUES = {"D1": "T1595", "D2": "T1046", "D3": "T1110", "D4": "T1048", "D5": "T1686.002", "D6": "T1071"}


def logs(*attacks, seed=7, build=None):
    day = generate_logs.Day("2026-12-20", seed)
    day.normal()
    for name in attacks:
        day.attack(name)
    if build:
        build(day)
    return day.lines()


def fired(lines):
    return [alert[0] for alert in detections.run(lines)]


class Detections(unittest.TestCase):
    def test_normal_days_are_silent(self):
        for seed in range(1, 21):
            with self.subTest(seed=seed):
                self.assertEqual(fired(logs(seed=seed)), [])

    def test_each_attack_raises_only_its_own_alert(self):
        for name in generate_logs.ATTACKS:
            with self.subTest(name):
                self.assertEqual(fired(logs(name)), [name])

    def test_all_six_on_one_day(self):
        self.assertEqual(fired(logs(*generate_logs.ATTACKS)), ["D1", "D2", "D3", "D4", "D5", "D6"])


class Limits(unittest.TestCase):
    """One event under the limit stays quiet, the limit itself raises the alert."""

    def check(self, name, build, limit):
        self.assertEqual(fired(logs(build=lambda day: build(day, limit - 1))), [])
        self.assertEqual(fired(logs(build=lambda day: build(day, limit))), [name])

    def test_scan(self):
        def scan(day, ports):
            for i in range(ports):
                day.traffic(day.at("04:00"), "198.51.100.9", generate_logs.PUBLIC, 1000 + i, "port1", "port3", action="deny")
        self.check("D1", scan, 15)

    def test_admin(self):
        def guess(day, failures):
            for i in range(failures):
                day.admin(day.at("05:00"), "198.51.100.9", "admin", False)
            day.admin(day.at("05:10"), "198.51.100.9", "admin", True)
        self.check("D3", guess, 5)

    def test_admin_failures_more_than_15_minutes_ago_do_not_count(self):
        def slow(day):
            for _ in range(9):
                day.admin(day.at("05:00"), "198.51.100.9", "admin", False)
            day.admin(day.at("05:15"), "198.51.100.9", "admin", True)
        self.assertEqual(fired(logs(build=slow)), [])

    def test_beacon_with_human_timing(self):
        def person(day):
            for i in range(30):
                day.traffic(day.at("15:00") + generate_logs.dt.timedelta(seconds=i * 300 + day.random.randint(-120, 120)),
                            "10.0.10.37", "198.51.100.140", 443, "port2", "port1", sent=900)
        self.assertEqual(fired(logs(build=person)), [])

    def test_narrow_policy_edit_is_medium(self):
        day = generate_logs.Day("2026-12-20", 1)
        day.change(day.at("10:00"), "netadmin", "10.0.10.21", 5, "comments[ticket 118]")
        self.assertIn("severity medium", detections.run(day.lines())[0][3])


class SplunkApp(unittest.TestCase):
    """Splunk is not installed here, so these check what can be checked without it."""

    searches = detections.read_conf("savedsearches.conf")
    macros = detections.read_conf("macros.conf")

    def test_every_detection_has_a_search_with_its_technique(self):
        self.assertEqual([s.split()[0] for s in self.searches.sections()], list(detections.DETECTIONS))
        for section in self.searches.sections():
            self.assertTrue(self.searches[section]["description"].startswith(TECHNIQUES[section.split()[0]] + " "), section)

    def test_every_macro_exists_and_is_used(self):
        used = {m for s in self.searches.sections() for m in re.findall(r"`(\w+)`", self.searches[s]["search"])}
        self.assertEqual(used, set(self.macros.sections()))

    def test_every_field_in_the_searches_is_in_the_logs(self):
        seen = {k for line in logs(*generate_logs.ATTACKS) for k in detections.parse(line)}
        wanted = {"type", "action", "srcintfrole", "dstintfrole", "srcip", "dstip", "dstport", "sentbyte", "logid", "user", "ui", "cfgpath", "cfgobj", "cfgattr"}
        self.assertLessEqual(wanted, seen)

    def test_quotes_and_brackets_are_balanced(self):
        for section in self.searches.sections():
            query = re.sub(r"\\.", "", self.searches[section]["search"])
            outside = re.sub(r'"[^"]*"', "", query)
            self.assertNotIn('"', outside, section)
            self.assertEqual(outside.count("("), outside.count(")"), section)
            self.assertEqual(outside.count("`") % 2, 0, section)

    def test_sample_file_is_what_the_generator_writes(self):
        made = subprocess.run([sys.executable, str(ROOT / "generate_logs.py")], capture_output=True, text=True, check=True).stdout
        self.assertEqual(made, (ROOT / "samples" / "fortigate.log").read_text(encoding="utf-8"))


class RealLogs(unittest.TestCase):
    def test_sessions_ended_by_reset_or_timeout_still_count(self):
        for ending in ("client-rst", "server-rst", "timeout"):
            for name in ("D4", "D6"):
                with self.subTest(name=name, ending=ending):
                    lines = [line.replace('action="close"', f'action="{ending}"') for line in logs(name)]
                    self.assertEqual(fired(lines), [name])

    def test_events_without_ports_or_time_zone_do_not_stop_the_run(self):
        ping = 'date=2026-12-20 time=10:00:00 type="traffic" srcip=10.0.10.5 srcintfrole="lan" dstip=192.0.2.1 dstintfrole="wan" action="accept"'
        probe = ping.replace('srcintfrole="lan"', 'srcintfrole="wan"').replace('"accept"', '"deny"')
        self.assertEqual(fired([ping, probe]), [])

    def test_an_escaped_quote_cannot_add_a_field(self):
        event = detections.parse(r'date=2026-12-20 time=10:00:00 srcip=10.0.0.1 user="a\" srcip=9.9.9.9 x=\""')
        self.assertEqual(event["srcip"], "10.0.0.1")

if __name__ == "__main__":
    unittest.main()
