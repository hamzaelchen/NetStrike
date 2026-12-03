# NetStrike — Final report

A 7-day, hands-on Purple Team lab built end to end on an isolated virtual network: attacker,
target, detection, response, and a dashboard to tie it together. This report is the project's
portfolio centerpiece — a narrative summary of what was built, attacked, detected, defended, and
learned, with links to each day's detailed evidence.

## Scope and environment

- **Hypervisor:** VMware Workstation 26.0.1, Windows host
- **Network:** VMware LAN Segment `netstrike-lab` — no DHCP, no NAT, no host adapter, no default
  gateway. Isolation was independently re-verified after every network-touching change throughout
  the project (no route to `8.8.8.8`, no route to the host).
- **Machines:**

  | Machine | Role | OS | IP |
  |---|---|---|---|
  | NetStrike-Kali | Attacker / analyst | Kali Linux 2026.3 | 192.168.56.10/24 |
  | NetStrike-Target | Vulnerable target | Ubuntu Server 26.04.1 LTS | 192.168.56.20/24 |

> **Scope and authorization.** Every scan and attack in this project targeted only the author's
> own virtual machines on this isolated network.

## Day-by-day summary

### Day 1 — Isolated network infrastructure
Built the `netstrike-lab` LAN Segment with static IPs and no gateway, and proved isolation by
showing no default route existed and that both the internet (`8.8.8.8`) and the physical host
were unreachable from either VM. Connectivity between Kali and the target was confirmed with
`ping` and `ip neigh show` (ARP resolution). See [docs/network-setup.md](network-setup.md).

### Day 2 — Reconnaissance
Full TCP SYN scan of the target (`nmap -sS -p- -n`) run with a simultaneous `tcpdump` capture,
cross-checked in Wireshark/tshark: one open port (22/SSH, OpenSSH 10.2p1), 65,534 closed ports
each answering with a single RST — a clean, textbook Nmap SYN-scan fingerprint. The capture was
correlated against the target's own view (`ss -tulpn`) and host logs (source port 39360) to prove
the same scan was visible from both the wire and the target itself. See
[red-team/reconnaissance](../red-team/reconnaissance/reconnaissance-report.md).

### Day 3 — Controlled attack simulation
Two attack classes executed against DVWA/SSH on the target:
- **SQL injection** — boolean-based bypass (`' or '0'='0`) and UNION-based extraction of the
  `users` table, revealing unsalted MD5 password hashes (two accounts sharing an identical hash,
  i.e. an identical password, visible without cracking anything).
- **SSH brute-force** — Hydra against `labadmin`, correlated with `/var/log/auth.log`, confirming
  at the time that **no rate-limiting or lockout mechanism existed** on the target — the gap Day 6
  would later close.

Both attacks were correlated line-by-line against Apache/auth logs before any detection tooling
existed, establishing the "what does an attack actually look like in the logs" baseline. See
[red-team/sql-injection](../red-team/sql-injection/sql-injection-report.md) and
[red-team/ssh-bruteforce](../red-team/ssh-bruteforce/ssh-bruteforce-report.md).

### Day 4 — Traffic analysis and intrusion detection (Suricata)
Installed and configured Suricata as a network IDS on the target, loaded the Emerging Threats
Open ruleset (69,611 rules), and replayed all three Day 2/3 attack techniques to confirm each one
now triggered a real-time alert: the Nmap scan, the SSH brute-force, and the SQL injection.

The standout finding was a **detection bug, not an attack bug**: with `HOME_NET` scoped to the
whole lab subnet, the SSH brute-force rule (scoped `$EXTERNAL_NET -> $HOME_NET`) silently never
fired, because the attacker (Kali) was itself inside `HOME_NET` and so could never match
`$EXTERNAL_NET`. Narrowing `HOME_NET` to the protected host alone (`192.168.56.20/32`) fixed it —
a concrete illustration of how an IDS can be technically "running" while being functionally blind
to the exact attack it was meant to catch. See
[blue-team/suricata-ids](../blue-team/suricata-ids/suricata-ids-report.md).

### Day 5 — Security dashboard (FastAPI, React, SQLite)
Built a small full-stack dashboard — FastAPI backend, SQLite storage, React/Vite frontend —
scoped deliberately to Suricata alerts only, rather than a multi-day data recap, to keep it
focused and genuinely useful as a SOC-style view: total alert count, severity breakdown, top
triggered signatures, attacking source IPs, and a filterable/paginated alert table. The backend
parses Suricata's native `eve.json` format directly, so it can ingest a real export at any time,
not just the Day 4 sample data it ships with. See [docs/day5-dashboard.md](day5-dashboard.md).

### Day 6 — Defense and incident response
Closed the detection-to-response gap left open since Day 3/4: installed and configured fail2ban
on the target, replayed the SSH brute-force attack again, and verified — this time — that the
attacker's IP was automatically banned (confirmed both server-side via `fail2ban-client` and from
the attacker's own terminal, where a further SSH attempt returned `Connection refused`). The
underlying mechanism turned out to be an **nftables** rule rather than legacy iptables (Ubuntu
26.04's default), rejecting the banned IP's SSH traffic with ICMP port-unreachable. The full
automated ban -> unban -> re-ban lifecycle was captured in `fail2ban.log`, and a short,
reusable incident-response runbook (detect -> triage -> contain -> verify -> recover -> document)
was written for this alert class going forward. See
[blue-team/incident-response](../blue-team/incident-response/incident-response-report.md).

### Day 7 — Testing, documentation, final report
This report, plus the postponed Day 1 networking quiz (see
[docs/networking-notes.md](networking-notes.md)), a documentation pass over the whole repository,
and making the repository public.

## Key findings and lessons learned

1. **Detection and defense are different problems.** Suricata detecting the brute-force attack
   (Day 4) did nothing to stop it; the attack only actually failed once fail2ban was added
   (Day 6). A SOC that only alerts, without a containment action tied to it, has closed half the
   loop.
2. **A security control can fail silently.** The `HOME_NET` misconfiguration didn't crash
   Suricata or throw an error — it just quietly never matched the rule it was supposed to. The
   lesson generalizes well beyond Suricata: any rule scoped by network membership needs the
   scoping itself tested against the real attacker position, not assumed correct because the
   service reports "running."
3. **Unsalted hashing is a real, demonstrable weakness, not just a textbook warning.** Extracting
   DVWA's `users` table made the "two users share a password" fact visible directly from the raw
   hash values, with zero cracking effort — a concrete, hands-on version of a fact usually only
   stated abstractly.
4. **Isolation needs to be re-verified after every change, not assumed to persist.** Every time
   a NAT adapter was temporarily added for package installation (Suricata, fail2ban) or the VM
   files were moved between drives, isolation was explicitly re-checked afterward (no default
   route, `8.8.8.8` unreachable) rather than trusted to still hold.
5. **Tooling quirks cost as much time as the security content itself.** VM console paste
   limitations (multi-line/quoted commands failing or corrupting), AZERTY/QWERTY keyboard
   mismatches between host and guest, and a Suricata log-reading backend assumption (file vs
   journald) were all real obstacles worked through during the project — documented in
   `PROJECT_PROGRESS.md`'s "Problems encountered and solutions" table as part of the record, not
   smoothed over.

## Repository layout

```text
docs/             architecture, networking notes, dashboard docs, this report
infrastructure/   hypervisor, network and firewall configuration
red-team/         reconnaissance and attack simulations (Days 2-3)
blue-team/        Suricata IDS and incident response (Days 4 and 6)
backend/          FastAPI service — Suricata alerts API (Day 5)
frontend/         React dashboard — Suricata alerts, Vite (Day 5)
scripts/          helper scripts
reports/          assessment reports
screenshots/      evidence
```

## Possible next steps

- Ingest a full real `eve.json` export from NetStrike-Target (instead of the Day 4/5 sample data)
  once a transfer path — e.g. a VMware shared folder — is set up, without needing to re-expose
  the target to the internet.
- Add a UFW default-deny firewall policy, once an out-of-band console recovery plan is documented
  (deliberately deferred in Day 6 to avoid an accidental SSH lockout).
- Make fail2ban's `bantime` incremental, so repeat offenders face progressively longer bans.
- Feed fail2ban's ban events into the Day 5 dashboard as an "active defenses" panel, alongside
  the raw alerts.
