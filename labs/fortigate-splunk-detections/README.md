# FortiGate to Splunk: six detections

A small Splunk app with six searches for FortiGate logs, a generator that writes a day of logs with six attacks hidden in it, and tests that prove each search finds its attack and nothing else.

```mermaid
flowchart LR
  A[FortiGate<br>traffic and event logs] -->|syslog| B[Splunk<br>props.conf]
  B --> C[Six searches<br>savedsearches.conf]
  D[Thresholds<br>macros.conf] --> C
  D --> E[detections.py<br>same logic in Python]
  F[generate_logs.py] --> E
  C --> G[Alert]
  E --> H[Tests]
```

## Detections

| ID | Finds | Limit | MITRE ATT&CK v20.2 |
|---|---|---|---|
| D1 | Port scan from the internet | 15 ports in 5 minutes | T1595 Active Scanning |
| D2 | DMZ server probes the office network | 3 targets in 10 minutes | T1046 Network Service Discovery |
| D3 | Admin password guessed: failures, then a login | 5 failures in 15 minutes | T1110 Brute Force |
| D4 | Large upload to one outside address | 500 MB in an hour | T1048 Exfiltration Over Alternative Protocol |
| D5 | Firewall policy changed, high if it opens "all" | every change | T1686.002 Network Device Firewall |
| D6 | Beacon: very regular connections to one address | 12 connections, 10% jitter | T1071 Application Layer Protocol |

## Try it without Splunk

```console
$ python3 detections.py samples/fortigate.log
D1  03:10  198.51.100.77   64 closed ports tried in 5 minutes
D2  14:40  10.0.20.10      12 office targets tried in 10 minutes
D3  02:16  198.51.100.91   admin logged in after 9 failures
D4  22:00  10.0.10.31      740 MB sent to 198.51.100.201
D5  02:21  198.51.100.91   admin changed policy 12, severity high
D6  15:00  10.0.10.37      36 connections to 198.51.100.140, one every 300 seconds
```

The sample is 1,244 events for 20 December 2026. The normal traffic contains look-alikes on purpose: an approved night backup larger than the upload limit, time sync as regular as a beacon, an admin who mistypes a password twice, and everyday internet noise.

## Try it in Splunk

1. Copy `fgt_lab` to `$SPLUNK_HOME/etc/apps/` and restart Splunk.
2. Settings, Add data, Upload: choose `samples/fortigate.log`, source type `fgt_lab`, index `main`.
3. Open the FortiGate detection lab app, then Reports. Run each search over **All time**.
4. For your own logs, edit `fgt_logs` and the limits in `macros.conf`, check the results, then turn the schedules on.

## What is tested, and what is not

- `python3 -m unittest discover -s tests` runs 16 tests. Each attack raises only its own alert, 20 different normal days raise none, and the limits hold one event below and at the threshold.
- `detections.py` repeats the logic of the searches in Python and reads its limits from the same `macros.conf`.
- **The searches were run in Splunk Enterprise 10.9.0** on 28 December 2026, as saved reports over all time. They returned the same six alerts as `detections.py` on the sample log, and none on three normal days (3,351 events). This was done by hand: CI runs only the Python tests.
- The searches and `props.conf` were changed on 31 December 2026 (sessions ended by a reset or timeout now count, and time is read from `eventtime`). This version has not been run in Splunk again.
- They have not been run on logs from a real network.

## Limits

- The logs are invented. Field names and log IDs follow Fortinet's log reference: `0000000013` for forward traffic, `0100032001` and `0100032002` for admin logins, `0100044547` for a changed object.
- D6 measures the spread of all gaps, so one extra connection to the same address and port, hours away, can hide a beacon.
- D1, D2 and D4 count in fixed windows, so an attack that straddles two windows can stay under the limit.
- A patient attacker stays under every limit. Lower limits catch more and cost more false alarms; measure your own normal traffic first.
- D1 and D2 need the implicit deny to be logged (`set fwpolicy-implicit-log enable`).
