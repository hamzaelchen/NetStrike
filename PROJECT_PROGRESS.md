# PROJECT_PROGRESS

## Current status

- **Day:** 1 - Network infrastructure
- **Phase:** infrastructure (almost complete; quiz and Git push remaining)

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

## Remaining tasks (Day 1)

- [ ] Day 1 quiz - postponed to the end of the project (7 questions: mask, gateway, ARP, error messages, ICMP, hash, SSH host key)
- [ ] `docs/networking-notes.md` - to be written from the quiz answers

## Problems encountered and solutions

| Problem | Cause | Solution |
|---|---|---|
| `VirtualizationFirmwareEnabled = False` | Windows hypervisor (VBS) already running | Confirmed with `systeminfo`; kept VBS on, used VMware |
| Kali showed 192.168.33.30 | The original (mini-SOC) Kali was started by mistake | Started the `NetStrike-Kali` clone; read the VM name in the tab |
| Kali -> target: `Destination Host Unreachable` | ARP failed while the target was not yet ready | Pinged again once the target was up; ARP entry became REACHABLE |
| Target: `Network is unreachable` | Mistyped address (192.168.50.10, 192.168.55.10) | Typed the correct address 192.168.56.10 |
| Git `dubious ownership` | Drive does not record file ownership | `git config --global --add safe.directory D:/Lab-SOC/NetStrike` |
| Forgotten target login | Username not remembered | Username was `labadmin`; second attempt succeeded |

## Commands learned

- `ssh user@host`, `hostnamectl set-hostname`, `systemctl is-active ssh`
- `ip -br a`, `ip route`, `ip neigh show`, `ip -br link show eth0`
- `ping -c 4 <ip>`, `ping -w 2`
- `nmcli connection show`, `nmcli connection modify ... ipv4.method manual ipv4.addresses ...`, `nmcli connection up`
- `Get-FileHash <iso> -Algorithm SHA256` (PowerShell)
- `Select-String -Path <vmx> -Pattern ...` (PowerShell)
- `git init -b main`, `git add`, `git commit -m`, `git log --oneline`, `git status`

## Concepts understood

- A LAN Segment is a private virtual switch: no DHCP, NAT or host link
- /24 mask: hosts in the same prefix talk directly; others need a router
- ARP resolves an IP to a MAC before any IP packet is sent on the local network
- Hash identity proves integrity, not authenticity (GPG signature gives authenticity)
- Full clone vs linked clone

## Git commits

- `48bbde7` chore: add .gitignore for secrets and VM images
- `a788137` docs: add README, progress log and network setup evidence

## Next steps

- Finish Day 1 (see remaining tasks), then wait for approval before Day 2
- Day 2: TCP/UDP, three-way handshake, Nmap, Wireshark, reconnaissance report
