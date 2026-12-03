# NetStrike - Network Attack & Defense Simulation Lab

A small, isolated corporate-network lab used to practice a complete Purple Team workflow:

**Reconnaissance -> Attack simulation -> Detection -> Investigation -> Defense -> Retesting**

> **Scope and authorization.** Every scan and attack in this project targets only the author's own
> virtual machines on an isolated virtual network. Do not point any of this at systems you do not own.

## Status

7-day build, complete. See [docs/final-report.md](docs/final-report.md) for the full narrative summary.

| Day | Topic | Status |
|---|---|---|
| 1 | Isolated network infrastructure | Done, evidence in [docs/network-setup.md](docs/network-setup.md) |
| 2 | Reconnaissance (Nmap, Wireshark) | Done, report in [red-team/reconnaissance](red-team/reconnaissance/reconnaissance-report.md) |
| 3 | Controlled attack simulation (DVWA, SSH) | Done, reports in [red-team/sql-injection](red-team/sql-injection/sql-injection-report.md) and [red-team/ssh-bruteforce](red-team/ssh-bruteforce/ssh-bruteforce-report.md) |
| 4 | Traffic analysis and IDS (Suricata) | Done, report in [blue-team/suricata-ids](blue-team/suricata-ids/suricata-ids-report.md) |
| 5 | Security dashboard (FastAPI, React, SQLite) | Done, see [docs/day5-dashboard.md](docs/day5-dashboard.md) |
| 6 | Defense and incident response | Done, report in [blue-team/incident-response](blue-team/incident-response/incident-response-report.md) |
| 7 | Testing, documentation, report | Done, see [docs/final-report.md](docs/final-report.md) |

Progress log: [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md)

## Lab architecture

| Machine | Role | OS | IP |
|---|---|---|---|
| NetStrike-Kali | Attacker / analyst | Kali Linux 2026.3 | 192.168.56.10/24 |
| NetStrike-Target | Vulnerable target | Ubuntu Server 26.04.1 LTS | 192.168.56.20/24 |

- Hypervisor: VMware Workstation 26.0.1 (Windows host)
- Network: VMware LAN Segment `netstrike-lab` - no DHCP, no NAT, no host adapter, no gateway
- Isolation was verified: no default route on Kali, `8.8.8.8` and the host are unreachable

See [docs/network-setup.md](docs/network-setup.md) for the full setup and test results.

## Repository layout

```text
docs/             architecture and setup documentation
infrastructure/   hypervisor, network and firewall configuration
red-team/         reconnaissance and attack simulations
blue-team/        Suricata, packet analysis, incident response
backend/          FastAPI service (Suricata alerts API)
frontend/         React dashboard (Suricata alerts, Vite)
scripts/          helper scripts
reports/          assessment reports
screenshots/      evidence
```

Directories are populated as each day is completed; empty ones are placeholders for upcoming work.

## Reproducing the base lab

1. Create a VMware **LAN Segment** named `netstrike-lab` (Virtual Machine Settings > Network Adapter > LAN Segments).
2. Install Ubuntu Server (verify the ISO SHA-256 against the official `SHA256SUMS`), static IP `192.168.56.20/24`, no gateway, no DNS.
3. Use a Kali VMware image, connect it to `netstrike-lab`, set `192.168.56.10/24` with `nmcli`.
4. Check with `ping`, `ip neigh show`, `ip route`, and confirm `8.8.8.8` is unreachable.
