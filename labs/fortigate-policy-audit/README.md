# FortiGate policy audit

Reads a FortiGate configuration backup and lists risky or useless firewall policies. It works on the text file only: it never connects to a firewall and never changes anything.

```console
$ python3 fgt_audit.py samples/branch-fw.conf
samples/branch-fw.conf: 12 findings (1 critical, 3 high, 6 medium, 2 low)

CRITICAL FGT03  Remote access or database port open to the whole internet
                 policy 2 (vendor-support): RDP open from port1; use a VPN or limit the source
HIGH     FGT02  Policy allows every service
                 policy 4 (office-internet): list the services it needs instead of ALL
...
```

## Checks

| ID | Severity | Finds |
|---|---|---|
| FGT01 | Critical | A policy that allows any source, any destination and any service |
| FGT02 | High | A policy that allows every service |
| FGT03 | Critical | RDP, SSH, Telnet, SMB, VNC or a database open to the whole internet |
| FGT04 | High | The DMZ may start connections to the internal network |
| FGT05 | High | Management access enabled on an internet-facing interface |
| FGT06 | Medium | FTP, Telnet or TFTP allowed |
| FGT07 | Medium | Internet traffic allowed without security profiles |
| FGT08 | Medium | A policy that can never match, because an earlier one covers it |
| FGT09 | Medium | Allowed sessions that are not fully logged |
| FGT10 | Medium | Traffic dropped by the implicit deny is not logged |
| FGT11 | Low | A disabled policy left in the rule base |
| FGT12 | Low | A policy with no name |

FGT08 is the interesting one. It compares networks, address ranges, groups, service ports and interfaces, so it sees that `10.0.10.64/27` on HTTPS sits inside `10.0.10.0/24` on ALL. It stays quiet when the earlier policy depends on a user, a schedule or a negated object.

## Options

```sh
python3 fgt_audit.py backup.conf --format json          # for other tools
python3 fgt_audit.py backup.conf --fail-on high         # exit code 1, for a pipeline
python3 fgt_audit.py backup.conf --wan port1 --dmz port3 # when interface roles are not set
python3 fgt_audit.py --list-checks
```

A backup holds password hashes and addresses. Keep real ones out of this repository.

## Limits

- IPv4 policies only. NAT, IPv6 policies and the content of security profiles are not checked.
- FQDN, geography and internet-service objects are compared by name, not by address.
- Interfaces need a role (`wan`, `lan`, `dmz`) in the configuration or on the command line for FGT03, FGT04, FGT05 and FGT07.
- Written from Fortinet's CLI documentation and tested on invented configurations, not on a production backup.

## Tests

```sh
python3 -m unittest discover -s tests
```

25 tests: each check on its own, the cases that must stay quiet, multi-VDOM backups, and damaged files.
