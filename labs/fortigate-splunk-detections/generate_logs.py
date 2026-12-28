#!/usr/bin/env python3
"""Write one invented working day of FortiGate logs, with six attacks hidden in normal traffic.

    python3 generate_logs.py > samples/fortigate.log
    python3 generate_logs.py --date 2026-12-28 --only D3

Nothing here comes from a real network. Outside addresses are from the documentation
ranges (RFC 5737). The same seed always writes the same file.
"""
import argparse
import datetime as dt
import random

ROLES = {"port1": "wan", "port2": "lan", "port3": "dmz"}
OFFICE = [f"10.0.10.{n}" for n in range(20, 44)]
WEB, FILES, PUBLIC = "10.0.20.10", "10.0.10.25", "203.0.113.10"
BACKUP, NTP, DNS = "192.0.2.50", "192.0.2.123", "192.0.2.53"
SITES = [f"198.51.100.{n}" for n in range(10, 60)]
ATTACKS = {
    "D1": "port scan from 198.51.100.77",
    "D2": "DMZ web server probes the office network",
    "D3": "admin password guessed from 198.51.100.91",
    "D4": "740 MB uploaded from 10.0.10.31",
    "D5": "policy 12 opened to all by the stolen admin account",
    "D6": "beacon from 10.0.10.37 every 5 minutes",
}


class Day:
    def __init__(self, date: str, seed: int):
        self.start = dt.datetime.fromisoformat(date).replace(tzinfo=dt.timezone(dt.timedelta(hours=2)))
        self.random = random.Random(seed)
        self.events: list[tuple[dt.datetime, str]] = []
        self.session = 100000

    def at(self, clock: str) -> dt.datetime:
        hours, minutes = map(int, clock.split(":"))
        return self.start + dt.timedelta(hours=hours, minutes=minutes)

    def write(self, when: dt.datetime, fields: dict) -> None:
        head = {"date": when.strftime("%Y-%m-%d"), "time": when.strftime("%H:%M:%S"), "devname": "lab-fgt", "devid": "FGVMLAB000000001",
                "eventtime": int(when.timestamp()) * 10 ** 9, "tz": "+0200"}
        bare = {"date", "time", "eventtime", "srcip", "srcport", "dstip", "dstport", "sessionid", "proto", "policyid", "duration", "sentbyte", "rcvdbyte", "cfgtid"}
        self.events.append((when, " ".join(f"{k}={v}" if k in bare else f'{k}="{v}"' for k, v in {**head, **fields}.items())))

    def traffic(self, when, src, dst, port, inside, outside, action="close", policy=5, service="HTTPS", sent=0, received=0, proto=6):
        self.session += 1
        self.write(when.replace(microsecond=0), {
            "logid": "0000000013", "type": "traffic", "subtype": "forward", "level": "notice", "vd": "root",
            "srcip": src, "srcport": self.random.randint(20000, 60000), "srcintf": inside, "srcintfrole": ROLES[inside],
            "dstip": dst, "dstport": port, "dstintf": outside, "dstintfrole": ROLES[outside],
            "sessionid": self.session, "proto": proto, "action": action, "policyid": 0 if action == "deny" else policy,
            "policytype": "policy", "service": service, "duration": 0 if action == "deny" else self.random.randint(1, 180),
            "sentbyte": sent, "rcvdbyte": received})

    def admin(self, when, src, user, ok):
        self.write(when, {
            "logid": "0100032001" if ok else "0100032002", "type": "event", "subtype": "system",
            "level": "information" if ok else "alert", "vd": "root",
            "logdesc": "Admin login successful" if ok else "Admin login failed", "user": user, "ui": f"https({src})",
            "method": "https", "srcip": src, "dstip": "203.0.113.2", "action": "login", "status": "success" if ok else "failed",
            "reason": "none" if ok else "passwd_invalid",
            "msg": f"Administrator {user} logged in successfully from https({src})" if ok
            else f"Administrator {user} login failed from https({src}) because of invalid password"})

    def change(self, when, user, src, policy, attributes):
        self.write(when, {
            "logid": "0100044547", "type": "event", "subtype": "system", "level": "information", "vd": "root",
            "logdesc": "Object attribute configured", "user": user, "ui": f"GUI({src})", "action": "Edit",
            "cfgtid": self.random.randint(10 ** 6, 10 ** 7), "cfgpath": "firewall.policy", "cfgobj": policy,
            "cfgattr": attributes, "msg": f"Edit firewall.policy {policy}"})

    # ---------- Normal traffic, including things that look a little like an attack ----------
    def normal(self):
        r = self.random
        for _ in range(620):  # staff browsing
            when = self.at("08:30") + dt.timedelta(seconds=r.triangular(0, 9 * 3600, 3 * 3600))
            self.traffic(when, r.choice(OFFICE), r.choice(SITES), 443, "port2", "port1", sent=r.randint(800, 90000), received=r.randint(4000, 4 * 10 ** 6))
        for _ in range(300):  # visitors on the website
            when = self.at("00:00") + dt.timedelta(seconds=r.randint(0, 86399))
            self.traffic(when, f"198.51.100.{r.randint(100, 250)}", PUBLIC, 443, "port1", "port3", policy=1, sent=r.randint(500, 4000), received=r.randint(9000, 400000))
        for _ in range(140):  # everyday internet noise: one or two closed ports per stranger
            when = self.at("00:00") + dt.timedelta(seconds=r.randint(0, 86399))
            self.traffic(when, f"192.0.2.{r.randint(130, 250)}", PUBLIC, r.choice([22, 23, 445, 3389, 8080]), "port1", "port3", action="deny", service="tcp")
        for minute in range(0, 24 * 60, 30):  # time sync is as regular as a beacon
            self.traffic(self.at("00:00") + dt.timedelta(minutes=minute), FILES, NTP, 123, "port2", "port1", service="NTP", proto=17, sent=76, received=76)
        for hour in range(3):  # approved night backup is larger than the exfiltration limit
            self.traffic(self.at("01:10") + dt.timedelta(minutes=12 * hour), FILES, BACKUP, 443, "port2", "port1", sent=420 * 1024 ** 2, received=10 ** 6)
        self.traffic(self.at("13:20"), "10.0.10.28", SITES[4], 443, "port2", "port1", sent=310 * 1024 ** 2, received=10 ** 6)  # a big but normal upload
        for second in (0, 21):  # one wrong office address, twice
            self.traffic(self.at("11:05") + dt.timedelta(seconds=second), WEB, FILES, 445, "port3", "port2", action="deny", service="SMB")
        for second, ok in ((0, False), (9, False), (25, True)):  # an admin mistypes a password
            self.admin(self.at("08:52") + dt.timedelta(seconds=second), "10.0.10.21", "netadmin", ok)

    # ---------- The six attacks ----------
    def attack(self, name):
        r = self.random
        if name == "D1":
            for i, port in enumerate(r.sample(range(20, 10000), 64)):
                self.traffic(self.at("03:12") + dt.timedelta(seconds=i * 2), "198.51.100.77", PUBLIC, port, "port1", "port3", action="deny", service="tcp")
        elif name == "D2":
            for i, host in enumerate(range(20, 32)):
                self.traffic(self.at("14:41") + dt.timedelta(seconds=i * 7), WEB, f"10.0.10.{host}", 445 if i % 2 else 3389, "port3", "port2", action="deny", service="SMB" if i % 2 else "RDP")
        elif name == "D3":
            for i in range(9):
                self.admin(self.at("02:05") + dt.timedelta(seconds=i * 65), "198.51.100.91", "admin", False)
            self.admin(self.at("02:16"), "198.51.100.91", "admin", True)
        elif name == "D4":
            for i in range(4):
                self.traffic(self.at("22:03") + dt.timedelta(minutes=9 * i), "10.0.10.31", "198.51.100.201", 443, "port2", "port1", sent=185 * 1024 ** 2, received=2 * 10 ** 6)
        elif name == "D5":
            self.change(self.at("02:21"), "admin", "198.51.100.91", 12, "srcaddr[office-lan->all]service[HTTPS->ALL]")
        elif name == "D6":
            for i in range(36):
                self.traffic(self.at("15:00") + dt.timedelta(seconds=i * 300 + r.randint(-6, 6)), "10.0.10.37", "198.51.100.140", 443, "port2", "port1", sent=r.randint(420, 460), received=r.randint(180, 220))

    def lines(self):
        return [line for _, line in sorted(self.events, key=lambda e: e[0])]


def main():
    parser = argparse.ArgumentParser(description="Write invented FortiGate logs.")
    parser.add_argument("--date", default="2026-12-20")
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--only", action="append", choices=ATTACKS, help="include only this attack (repeat for more)")
    parser.add_argument("--quiet-day", action="store_true", help="normal traffic only")
    args = parser.parse_args()
    day = Day(args.date, args.seed)
    day.normal()
    for name in [] if args.quiet_day else args.only or ATTACKS:
        day.attack(name)
    print("\n".join(day.lines()))


if __name__ == "__main__":
    main()
