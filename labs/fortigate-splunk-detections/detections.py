#!/usr/bin/env python3
"""The six searches from savedsearches.conf, written in Python so they can be tested without Splunk.

    python3 detections.py samples/fortigate.log

Thresholds come from fgt_lab/default/macros.conf, the file Splunk itself reads.
"""
from __future__ import annotations

import configparser
import datetime as dt
import pathlib
import re
import statistics
import sys
from collections import defaultdict

APP = pathlib.Path(__file__).resolve().parent / "fgt_lab" / "default"
FIELD = re.compile(r'(\w+)=(?:"((?:\\.|[^"\\])*)"|(\S+))')
# FortiGate's words for a session that was let through, however it ended.
ALLOWED = ("accept", "close", "client-rst", "server-rst", "timeout")


def read_conf(name: str) -> configparser.ConfigParser:
    conf = configparser.ConfigParser(interpolation=None, comment_prefixes=("#",), delimiters=("=",), strict=True)
    conf.optionxform = str
    text = (APP / name).read_text(encoding="utf-8")
    conf.read_string(re.sub(r"\\\n", " ", text))  # Splunk continues a line with a backslash
    return conf


_macros = read_conf("macros.conf")
LIMIT = {name: float(_macros[name]["definition"]) for name in
         ("scan_ports", "dmz_targets", "admin_failures", "upload_bytes", "beacon_connections", "beacon_jitter")}
APPROVED = set(re.findall(r'"([^"]+)"', _macros["approved_backup"]["definition"]))


def parse(line: str) -> dict:
    event = {k: re.sub(r"\\(.)", r"\1", quoted) if bare == "" else bare for k, quoted, bare in FIELD.findall(line)}
    tz = event.get("tz", "+0000")
    event["_time"] = dt.datetime.fromisoformat(f"{event['date']}T{event['time']}{tz[:3]}:{tz[3:]}").timestamp()
    return event


def windows(events, seconds, *keys):
    """Like `bin _time span=... | stats ... BY _time, keys`."""
    groups = defaultdict(list)
    for e in events:
        groups[(e["_time"] // seconds * seconds, *(e[k] for k in keys))].append(e)
    return sorted(groups.items())


def traffic(events, src, dst=None, actions=ALLOWED):
    return [e for e in events if e.get("type") == "traffic" and e.get("srcintfrole") == src and "dstport" in e
            and (dst is None or e.get("dstintfrole") == dst) and e.get("action") in actions]


def d1_port_scan(events):
    for (when, src), group in windows(traffic(events, "wan", actions=("deny",)), 300, "srcip"):
        ports = len({e["dstport"] for e in group})
        if ports >= LIMIT["scan_ports"]:
            yield when, src, f"{ports} closed ports tried in 5 minutes"


def d2_dmz_probe(events):
    for (when, src), group in windows(traffic(events, "dmz", "lan", ("deny",)), 600, "srcip"):
        targets = len({(e["dstip"], e["dstport"]) for e in group})
        if targets >= LIMIT["dmz_targets"]:
            yield when, src, f"{targets} office targets tried in 10 minutes"


def d3_admin_guessed(events):
    failures = defaultdict(list)
    for e in events:
        if e.get("logid") == "0100032002":
            failures[e["srcip"]].append(e["_time"])
        elif e.get("logid") == "0100032001":
            recent = sum(e["_time"] - t < 900 for t in failures[e["srcip"]])
            if recent >= LIMIT["admin_failures"]:
                yield e["_time"], e["srcip"], f"{e['user']} logged in after {recent} failures"


def d4_large_upload(events):
    allowed = [e for e in traffic(events, "lan", "wan") if e["dstip"] not in APPROVED]
    for (when, src, dst), group in windows(allowed, 3600, "srcip", "dstip"):
        sent = sum(int(e.get("sentbyte", 0)) for e in group)
        if sent >= LIMIT["upload_bytes"]:
            yield when, src, f"{sent / 1024 ** 2:.0f} MB sent to {dst}"


def d5_policy_changed(events):
    for e in events:
        if e.get("logid") == "0100044547" and e.get("cfgpath") == "firewall.policy":
            wide = re.search(r"(srcaddr|dstaddr)\[([^\]]*->)?all\]|service\[([^\]]*->)?ALL\]", e["cfgattr"])
            yield e["_time"], re.sub(r"^.*\((.*)\)$", r"\1", e["ui"]), f"{e['user']} changed policy {e['cfgobj']}, severity {'high' if wide else 'medium'}"


def d6_beacon(events):
    times = defaultdict(list)
    for e in traffic(events, "lan", "wan"):
        if e["dstport"] not in ("53", "123"):
            times[(e["srcip"], e["dstip"], e["dstport"])].append(e["_time"])
    for (src, dst, _), seen in sorted(times.items()):
        gaps = [b - a for a, b in zip(seen, seen[1:])]
        if len(seen) < LIMIT["beacon_connections"]:
            continue
        mean = statistics.mean(gaps)
        if mean >= 30 and statistics.stdev(gaps) / mean <= LIMIT["beacon_jitter"]:
            yield seen[0], src, f"{len(seen)} connections to {dst}, one every {mean:.0f} seconds"


DETECTIONS = {"D1": d1_port_scan, "D2": d2_dmz_probe, "D3": d3_admin_guessed,
              "D4": d4_large_upload, "D5": d5_policy_changed, "D6": d6_beacon}


def run(lines):
    events = sorted((parse(line) for line in lines if line.strip()), key=lambda e: e["_time"])
    return [(name, *alert) for name, detect in DETECTIONS.items() for alert in detect(events)]


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 detections.py LOGFILE")
    lab_time = dt.timezone(dt.timedelta(hours=2))
    with open(sys.argv[1], encoding="utf-8") as log:
        for name, when, source, detail in run(log):
            print(f"{name}  {dt.datetime.fromtimestamp(when, lab_time):%H:%M}  {source:<15} {detail}")
