# Network Setup

Isolated lab network for NetStrike. Hypervisor: VMware Workstation 26.0.1 on Windows
(Windows virtualization-based security stays enabled).

## Topology

| Machine | VM name | OS | vCPU / RAM / Disk | Interface | IP address | MAC |
|---|---|---|---|---|---|---|
| Attacker / analyst | NetStrike-Kali | Kali Linux 2026.3 (full clone of a prebuilt VMware image) | 4 / 4 GB / 80 GB | eth0 | 192.168.56.10/24 | 00:0c:29:14:5b:42 |
| Target | NetStrike-Target | Ubuntu Server 26.04.1 LTS | 2 / 3 GB / 25 GB | ens33 | 192.168.56.20/24 | 00:0c:29:c4:91:20 |

- Virtual switch: VMware **LAN Segment** named `netstrike-lab` (equivalent of a VirtualBox Internal Network).
  A LAN Segment has no DHCP, no NAT and no host adapter.
- Addressing: static, /24 (255.255.255.0), **no default gateway, no DNS**.
- Kali: configured with NetworkManager (profile `Wired connection 1`).
- Target: configured in the Ubuntu installer (manual IPv4).

## Why a LAN Segment

The lab will run scans and attacks. A LAN Segment guarantees that the VMs can only talk to each other:
not to the Windows host, not to the home network, not to the Internet.

## Image integrity

`ubuntu-26.04.1-live-server-amd64.iso` SHA-256, compared with the official `SHA256SUMS` file:

```
cc8a95cde20f6ced61a322420de00f10cc3c90ced545daa46cb9c1a117f1d927
```

Result: identical.

## Verification evidence (Day 1)

| Test | Command | Result |
|---|---|---|
| Kali -> Target | `ping -c 4 192.168.56.20` | 4/4 replies, 0% loss, ttl=64, 0.4-4.5 ms |
| Target -> Kali | `ping -c 4 192.168.56.10` | 4/4 replies, 0% loss, ttl=64 |
| ARP (Kali) | `ip neigh show` | `192.168.56.20 lladdr 00:0c:29:c4:91:20 REACHABLE` |
| ARP (Target) | `ip neigh show` | `192.168.56.10 lladdr 00:0c:29:14:5b:42 REACHABLE` |
| Routes (Kali) | `ip route` | only `192.168.56.0/24 dev eth0`, no default route |
| Internet isolation | `ping -c 2 -w 2 8.8.8.8` | `Network is unreachable` |
| Host isolation | `ping -c 2 -w 2 192.168.56.1` | 100% packet loss |

The first ICMP packet is slower than the following ones because it waits for ARP resolution.

## Known issues

- The target hostname is `netstrik-target` (typo made during installation). To be fixed with
  `sudo hostnamectl set-hostname netstrike-target`.
- The original Kali VM (previous mini-SOC lab) is a separate VM on another virtual network and
  must not be used for NetStrike.
