# PROJECT_PROGRESS

## Current status

- **Day:** 7 - Testing, documentation, final report — Done
- **Phase:** All 7 days complete. Final report written, Day 1 quiz answered, repository documentation finalized.

## Completed tasks

- [x] Checked host: Windows, Dell G15 (i7-10870H, 16 GB RAM), virtualization active
- [x] Hypervisor chosen: VMware Workstation 26.0.1 (VirtualBox kept as fallback)
- [x] Project structure created (`D:\Lab-SOC\NetStrike`), `.gitignore` written
- [x] Kali VM cloned (`NetStrike-Kali`), original untouched
- [x] Ubuntu Server 26.04.1 ISO downloaded and SHA-256 verified
- [x] `NetStrike-Target` created and installed (OpenSSH server enabled)
- [x] Isolated LAN Segment `netstrike-lab`, static IPs 192.168.56.10 / .20
- [x] Connectivity verified both ways (ping, ARP)
- [x] Isolation verified (no default route, Internet and host unreachable)
- [x] Snapshots `day1-network-ok` on both VMs (reported by the student, not independently checked)
- [x] Git repository initialized, first commit `48bbde7`
- [x] Documentation committed (`a788137`) and pushed to GitHub (`hamzaelchen/NetStrike`)
- [x] Target hostname corrected to `netstrike-target`, persistent after reboot
- [x] GitHub repository confirmed Private (to be made public on Day 7)
- [x] SSH from Kali to target works (`ssh labadmin@192.168.56.20`, `systemctl is-active ssh` = active)

## Completed tasks (Day 2)

- [x] TCP/UDP, ports, sockets, three-way handshake explained
- [x] Internal view of the target with `ss -tulpn` (only TCP/22 reachable)
- [x] Host discovery `nmap -sn` (2 hosts)
- [x] Full TCP SYN scan with simultaneous tcpdump capture (22 open, 65,534 closed)
- [x] Packet analysis in Wireshark/tshark: half-open handshake, closed-port RST, Nmap SYN fingerprint
- [x] Count validated: 65,534 RST in the capture = Nmap result
- [x] Version detection: OpenSSH 10.2p1 Ubuntu 2ubuntu3.5; banner read in the capture
- [x] Host-log vs network correlation (port 39360)
- [x] Report: `red-team/reconnaissance/reconnaissance-report.md`

## Completed tasks (Day 3)

- [x] VM lab relocated from drive `E:` to drive `D:` (SAROKH) without losing VM identity (MAC/UUID preserved via "I moved it") or breaking `netstrike-lab` network isolation
- [x] Network isolation re-verified after the move (no default route, `8.8.8.8` unreachable)
- [x] DVWA installed on `NetStrike-Target`: Apache2, PHP, MariaDB, `allow_url_include`/`display_errors` enabled, DVWA database initialized via `setup.php`
- [x] Target temporarily bridged to NAT for package downloads only, then fully reverted to the isolated `netstrike-lab` segment, with isolation re-verified after reverting (netplan backup/restore, `pvnID` match confirmed)
- [x] Nmap full TCP scan (before/after) to document the change in attack surface once DVWA/Apache was exposed
- [x] SQL Injection scenario executed against DVWA (Low security): boolean-based bypass (`' or '0'='0`) and UNION-based extraction of the `users` table (`UNION SELECT user, password FROM users -- -`); unsalted MD5 hashes revealed two accounts sharing the same password
- [x] Apache `access.log` correlated line-by-line with each injection payload sent
- [x] SSH brute-force scenario executed with Hydra from Kali against the target's `labadmin` account, using a short custom wordlist (`~/passlist.txt`); 0 valid passwords found (the real password was not in the list)
- [x] `/var/log/auth.log` correlated with the Hydra attempts (`unix_chkpwd`, `sshd-session` failures, PAM failure count), confirming no `fail2ban`/rate-limiting is in place on the target
- [x] Two Markdown reports written and committed to GitHub: `red-team/sql-injection/sql-injection-report.md` and `red-team/ssh-bruteforce/ssh-bruteforce-report.md`
- [x] `README.md` status table updated to mark Day 3 as done with links to both reports

## Remaining tasks (Day 3)

- [x] Restore DVWA security level back to "impossible" and cleanly power down both lab VMs to close out Day 3

## Remaining tasks (Day 2)

- [x] Commit and push the Day 2 evidence and report
- [ ] Wireshark screenshots for `screenshots/` (optional, not done — reconnaissance report stands on its own)

## Remaining tasks (Day 1)

- [x] Day 1 quiz answered (7 questions: mask, gateway, ARP, error messages, ICMP, hash, SSH host key)
- [x] `docs/networking-notes.md` written from the quiz answers, grounded in the lab's actual setup

## Problems encountered and solutions

| Problem | Cause | Solution |
|---|---|---|
| Wireshark showed 65,532 RST instead of 65,534 | pcap read while tcpdump was still writing (truncated file) | `sudo pkill -INT tcpdump`, recount with tshark: 65,534 |
| Commands pasted after `ssh` ran on the wrong host | Multi-line paste into an interactive command | Send one line at a time to interactive commands |
| `tshark -z follow,tcp,ascii,0` empty | Stream 0 was the SYN probe, without data | Followed stream 1 |
| `VirtualizationFirmwareEnabled = False` | Windows hypervisor (VBS) already running | Confirmed with `systeminfo`; kept VBS on, used VMware |
| Kali showed 192.168.33.30 | The original (mini-SOC) Kali was started by mistake | Started the `NetStrike-Kali` clone; read the VM name in the tab |
| Kali -> target: `Destination Host Unreachable` | ARP failed while the target was not yet ready | Pinged again once the target was up; ARP entry became REACHABLE |
| Target: `Network is unreachable` | Mistyped address (192.168.50.10, 192.168.55.10) | Typed the correct address 192.168.56.10 |
| Git `dubious ownership` | Drive does not record file ownership | `git config --global --add safe.directory D:/Lab-SOC/NetStrike` |
| Forgotten target login | Username not remembered | Username was `labadmin`; second attempt succeeded |
| Garbled login typing after moving VMs to drive `D:` | AZERTY host keyboard vs QWERTY-expecting VM session | Retried with the correct layout; password recalled by the student |
| VM console appeared to lose keyboard focus during the Day 3 log check | Unclosed/smart quotes in a manually typed `grep` command, not an actual focus loss | Retyped the command without quotes (not needed for a single word): `sudo grep labadmin /var/log/auth.log \| tail -10` |
| Wrong Apache log path typed repeatedly | `/var/log/apache/access.log` instead of `/var/log/apache2/access.log` | Pointed out the missing "2" in the path |
| VM kernel soft lockup (`CPU#1 stuck`) on the target console | Host resource contention from several VMs running at once | Resumed the paused VM from VMware's toolbar; resolved on its own |
| PowerShell commands failed (`sudo`/`ssh`/`mkdir`/`git` errors) | Run from `C:\WINDOWS\system32`, outside any git repo, with the placeholder `<chemin_du_fichier>` typed literally | Explained each cause; moved the GitHub file additions to direct browser automation instead of manual terminal steps |

## Commands learned

- `ss -tulpn`, `nmap -sn`, `nmap -sS -p- -n`, `nmap -sV -p 22`, `-oN`
- `tcpdump -i eth0 -n host <ip> -w file.pcap`, `pkill -INT tcpdump`
- Wireshark filters: `tcp.port == 22`, `ip.src == X && tcp.flags.reset == 1`, `arp`
- `capinfos -c`, `tshark -r -Y ... | wc -l`, `tshark -q -z follow,tcp,ascii,N`
- `journalctl -u ssh --since ... --no-pager`
- `ssh user@host`, `hostnamectl set-hostname`, `systemctl is-active ssh`
- `ip -br a`, `ip route`, `ip neigh show`, `ip -br link show eth0`
- `ping -c 4 <ip>`, `ping -w 2`
- `nmcli connection show`, `nmcli connection modify ... ipv4.method manual ipv4.addresses ...`, `nmcli connection up`
- `Get-FileHash <iso> -Algorithm SHA256` (PowerShell)
- `Select-String -Path <vmx> -Pattern ...` (PowerShell)
- `git init -b main`, `git add`, `git commit -m`, `git log --oneline`, `git status`
- `hydra -l <user> -P <wordlist> ssh://<ip> -t 1 -f`
- `grep <user> /var/log/auth.log`, `tail -10`

## Concepts understood

- A LAN Segment is a private virtual switch: no DHCP, NAT or host link
- /24 mask: hosts in the same prefix talk directly; others need a router
- ARP resolves an IP to a MAC before any IP packet is sent on the local network
- Hash identity proves integrity, not authenticity (GPG signature gives authenticity)
- Full clone vs linked clone
- "I moved it" vs "I copied it" in VMware preserves the VM's MAC address and UUID
- SQL Injection: boolean-based bypass vs UNION-based data extraction; unsalted MD5 hashes let identical passwords be spotted by comparing hash values
- Brute force resistance depends on rate-limiting (fail2ban, MaxAuthTries), not just password strength

## Git commits

- `48bbde7` chore: add .gitignore for secrets and VM images
- `a788137` docs: add README, progress log and network setup evidence
- Add SQL Injection attack report for DVWA
- Add SSH brute force attack report
- Update status of controlled attack simulation

## Next steps

- Day 4: traffic analysis and intrusion detection with Suricata

- Day 4 completed — see update below.

## Day 4 update — Traffic analysis and IDS (Suricata)

- **Day:** 4 - Traffic analysis and intrusion detection (Suricata) — Done
- **Phase:** Suricata installed and configured on NetStrike-Target, all three Day 3 attack classes (Nmap scan, SSH brute force, SQL injection) successfully detected

### Completed tasks (Day 4)

- [x] Suricata 8.0.3 installed on `NetStrike-Target` (temporary NAT adapter added for `apt`, then removed afterward)
- [x] Configured capture interface `ens33` (af-packet mode) in `/etc/suricata/suricata.yaml`
- [x] Downloaded and loaded Emerging Threats Open ruleset via `suricata-update` (69,611 rules, 53,634 enabled)
- [x] Suricata started and enabled as a systemd service, logging to `/var/log/suricata/` (`eve.json`, `fast.log`, `stats.log`)
- [x] Identified and fixed a `HOME_NET` misconfiguration: with `HOME_NET` set to the whole lab subnet (`192.168.56.0/24`), the attacker (Kali) was itself inside `HOME_NET`, so `$EXTERNAL_NET`-scoped rules (e.g. SSH brute-force detection) never matched; corrected by scoping `HOME_NET` to the protected host only (`192.168.56.20/32`)
- [x] Replayed the Nmap scan from Kali — detected (`ET SCAN Possible Nmap User-Agent Observed`, Priority 1)
- [x] Replayed the Hydra SSH brute-force attack — detected after the `HOME_NET` fix (`ET SCAN LibSSH Based Frequent SSH Connections Likely BruteForce Attack`, Priority 1), plus continuous low-level `SSH invalid banner` alerts during the attack
- [x] Replayed the SQL injection (UNION SELECT) against DVWA (security level temporarily lowered to "Low", then restored to "Impossible" afterward) — detected (`ET WEB_SERVER SELECT USER SQL Injection Attempt in URI`)
- [x] Report written and committed to GitHub: `blue-team/suricata-ids/suricata-ids-report.md`, with evidence screenshots for all three detections and the `HOME_NET` fix
- [x] `README.md` status table updated to mark Day 4 as done with a link to the report

### Git commits (Day 4)

- `Add Suricata IDS report for intrusion detection setup` — `blue-team/suricata-ids/` report and evidence images
- `Update traffic analysis status to 'Done' in README`

- Day 5 completed — see update below.

## Day 5 update — Security dashboard (FastAPI, React, SQLite)

- **Day:** 5 - Security dashboard (FastAPI, React, SQLite) — Done
- **Phase:** Built a dashboard displaying Suricata alerts only (scope chosen deliberately over a full
  multi-day recap), backed by a SQLite database fed from Suricata's `eve.json`

### Completed tasks (Day 5)

- [x] Backend (`backend/`): FastAPI app (`app/main.py`) exposing `GET /api/alerts` (filterable by
  severity, source IP, signature substring; paginated) and `GET /api/stats` (totals by severity,
  top signatures, alerting source IPs)
- [x] SQLite schema and connection helper (`app/database.py`) — table `alerts` with a uniqueness
  constraint to make re-imports idempotent
- [x] Ingestion script (`app/ingest.py`) that parses a Suricata `eve.json` file line by line and
  loads every `event_type: alert` record into the database; reusable on any future export
- [x] Seeded `backend/data/sample_eve.json` with the real alert events captured during Day 4
  (Nmap scan, SSH brute-force detection, SQL injection detection) in proper eve.json format, so the
  dashboard has genuine data to display without re-running the lab
- [x] Frontend (`frontend/`): React + Vite app — KPI cards, severity breakdown, top-signatures and
  source-IP bar charts, and a filterable/paginated alert table (`src/App.jsx` and
  `src/components/`)
- [x] Backend tested standalone (ingestion + both endpoints returning correct data) before handing
  off; frontend production build verified (`vite build`) before handing off
- [x] Documented the architecture and the data-flow constraint (isolated lab VM has no network path
  to the dashboard, so alerts are exported/ingested manually rather than streamed live) in
  `docs/day5-dashboard.md`
- [x] `README.md` status table and repository layout updated for Day 5

### Git commits (Day 5)

- `Add Day 5 security dashboard (FastAPI + React + SQLite)` — `backend/`, `frontend/`,
  `docs/day5-dashboard.md`

- Day 6 completed — see update below.

## Day 6 update — Defense and incident response

- **Day:** 6 - Defense and incident response — Done
- **Phase:** Closed the detection -> response gap left open since Day 4: fail2ban now
  automatically bans an attacker IP after repeated failed SSH logins, and the containment was
  verified both server-side and from the attacker's own terminal

### Completed tasks (Day 6)

- [x] fail2ban installed on `NetStrike-Target` (temporary NAT adapter added, then removed
  afterward, same pattern as Day 4)
- [x] `[sshd]` jail configured in `/etc/fail2ban/jail.local` (`backend = systemd`, `maxretry = 3`,
  `findtime = 120`, `bantime = 600`); fixed an initial `[ssh]` vs `[sshd]` section-name typo
- [x] Replayed the Day 3/4 SSH brute-force attack with Hydra against a short invalid-password list
  to trigger the ban threshold
- [x] Confirmed the ban server-side: `fail2ban-client status sshd` showed `192.168.56.10` banned
- [x] Confirmed containment from the attacker's side: a further SSH attempt from Kali returned
  `Connection refused` instead of reaching the password prompt
- [x] Identified the underlying mechanism: fail2ban uses an **nftables** backend on Ubuntu 26.04
  (table `inet f2b-table`, chain `f2b-chain`, rule `tcp dport 22 ip saddr @addr-set-sshd reject
  with icmp port-unreachable`) rather than legacy iptables
- [x] Captured the full automated lifecycle in `fail2ban.log`: ban -> automatic unban after the
  10-minute `bantime` -> renewed attempts -> second ban, with no manual intervention
- [x] Wrote a short, reusable incident-response runbook (detect -> triage -> contain -> eradicate
  /verify -> recover -> document) for this alert class
- [x] Report written and committed: `blue-team/incident-response/incident-response-report.md`,
  with evidence screenshots for installation, the jail, the replayed attack, the ban, the blocked
  connection, the nftables rule, and the log cycle
- [x] `README.md` status table updated to mark Day 6 as done with a link to the report
- [~] UFW / default-deny firewall policy deliberately **not** added in this pass, to avoid risking
  an SSH lockout with no out-of-band console recovery plan documented yet (see Recommendations in
  the report)

### Git commits (Day 6)

- `Add Day 6 incident response report and evidence (fail2ban)` — `blue-team/incident-response/`
  report and screenshots
- `Mark Day 6 defense and incident response as done in README`

- Day 7 completed — see update below.

## Day 7 update — Testing, documentation, final report

- **Day:** 7 - Testing, documentation, final report — Done
- **Phase:** Project wrap-up: answered the postponed Day 1 quiz, wrote a consolidated final
  report tying all 6 days together, cleaned up stale checklist items left over from earlier days,
  and prepared the repository to go public

### Completed tasks (Day 7)

- [x] Day 1 networking quiz answered and written up in `docs/networking-notes.md` (subnet mask,
  default gateway, ARP, "Destination Host Unreachable" vs "Network is unreachable", ICMP, hashing
  — illustrated with the unsalted-MD5 finding from Day 3 — and SSH host keys), grounded in this
  lab's own IPs and events rather than kept purely abstract
- [x] Final report written: `docs/final-report.md` — a day-by-day narrative summary (Days 1-6),
  5 key findings/lessons learned (detection vs defense, silent rule misconfiguration, unsalted
  hashing as a demonstrable weakness, isolation re-verification discipline, tooling quirks), and
  possible next steps
- [x] Closed out stale leftover checklist items from earlier days: Day 3's DVWA
  reset/VM-shutdown item, Day 2's commit/push item, and Day 1's quiz/notes item — all confirmed
  done and checked off
- [x] `README.md` status table updated to mark Day 7 as done, linking the final report; the
  "Work in progress" status line replaced with a completion statement

### Git commits (Day 7)

- `Add Day 1 networking quiz notes and final project report`
- `Mark Day 7 as done in README and close out stale checklist items`

## Next steps (after the 7-day build)

- Make the GitHub repository public (confirmed with the student before doing this).
- Possible follow-up: add a UFW default-deny policy once an out-of-band console recovery plan is
  documented, and/or make `bantime` incremental for repeat offenders.
- Possible follow-up: ingest a full real `eve.json` export from NetStrike-Target (instead of the
  Day 4/5 sample) once a transfer path (e.g. a VMware shared folder) is set up.
- Possible follow-up: feed fail2ban's ban events into the Day 5 dashboard as an "active defenses"
  panel.
