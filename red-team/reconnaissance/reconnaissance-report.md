# Day 2 - Network Reconnaissance Report

| Field | Value |
|---|---|
| Date | 2026-11-14 |
| Analyst | Hamza El Alami |
| Source host | NetStrike-Kali, 192.168.56.10 |
| Authorized scope | 192.168.56.0/24 (isolated VMware LAN Segment `netstrike-lab`) |
| Target | NetStrike-Target, 192.168.56.20 (Ubuntu Server 26.04.1 LTS) |
| Tools | Nmap 7.99, tcpdump, Wireshark / tshark, ss, journalctl |

## 1. Summary

- 2 live hosts on the lab network: the attacker and the target.
- The target exposes **one TCP service** out of 65,535: SSH on port 22.
- The service is **OpenSSH 10.2p1, Ubuntu package 2ubuntu3.5**, which announces itself in clear text.
- The internal view (`ss`) and the external view (Nmap) match exactly.
- The full-port SYN scan left **no trace** in the target's SSH logs; the version scan did. Detecting the
  SYN scan therefore needs network monitoring (planned for Day 4).
- UDP was not scanned (see section 8).

## 2. Methodology

| # | Time (UTC) | Command | Evidence |
|---|---|---|---|
| 1 | 11:03 | `sudo ss -tulpn` (on the target, internal view) | section 3 |
| 2 | 11:06 | `sudo nmap -sn 192.168.56.0/24` | [01-host-discovery.txt](01-host-discovery.txt) |
| 3 | 11:13 | `sudo nmap -sS -p- -n 192.168.56.20` with tcpdump running | [02-tcp-all-ports.txt](02-tcp-all-ports.txt), `02-syn-scan.pcap` (kept on Kali, not published) |
| 4 | 11:49 | `sudo nmap -sV -p 22 -n 192.168.56.20` with tcpdump running | [03-ssh-version.txt](03-ssh-version.txt), [03-version-scan.pcap](03-version-scan.pcap) |
| 5 | 11:57 | `sudo journalctl -u ssh --since "1 hour ago"` (on the target) | section 6 |

`02-syn-scan.pcap` (131,075 packets) is not committed: it is large and repetitive. Its figures are reported below.

## 3. Internal view - listening sockets on the target

Transcribed from `sudo ss -tulpn`:

| Proto | Local address | Process | Reachable from the network |
|---|---|---|---|
| tcp | 0.0.0.0:22, [::]:22 | sshd (socket held by systemd) | **Yes** |
| tcp/udp | 127.0.0.53:53, 127.0.0.54:53 | systemd-resolved | No (loopback) |
| udp | 127.0.0.1:323, [::1]:323 | chronyd | No (loopback) |

Expected external exposure: TCP/22 only.

## 4. Host discovery

`nmap -sn` as root on a local network uses ARP requests, which a host cannot ignore without losing connectivity.
Result: 2 hosts up in 2.14 s (192.168.56.10 and 192.168.56.20). The target MAC prefix `00:0C:29` identifies
VMware, which tells an attacker the environment is virtualized.

## 5. Port scan and packet analysis

### 5.1 Result

`22/tcp open ssh`, 65,534 ports `closed` (reset), 3.94 s. No port is `filtered`: no host firewall is active.

### 5.2 What the scan looks like on the wire

| Port state | Exchange observed | Example |
|---|---|---|
| Open | SYN -> SYN/ACK -> RST (Nmap aborts the handshake) | frames 41, 55, 58 (port 22) |
| Closed | SYN -> RST/ACK | frames 37, 51 (port 80) |

Validation with an independent source: `tshark -Y "ip.src == 192.168.56.20 && tcp.flags.reset == 1"` counts
**65,534** RST packets, identical to Nmap. `tcpdump` reported 0 packets dropped.

Methodology note: a first count gave 65,532 because the capture file was read while tcpdump was still
running (file truncated mid-packet). After stopping tcpdump the count matched. Rule: stop the capture before analysing it.

### 5.3 Scanner fingerprint (detection opportunities)

| Indicator | Nmap SYN scan | Normal Linux client |
|---|---|---|
| SYN size | 58 bytes | about 74 bytes |
| TCP window | 1024 | about 64,000 |
| TCP options | MSS only (1460) | MSS, SACK, timestamps, window scale |
| Source port | fixed (40807) for every destination port | new port per connection |
| Rate | about 65,000 destination ports in 4 s | a few connections |

These indicators are candidates for custom Suricata rules on Day 4.

## 6. Service identification

```
22/tcp open ssh OpenSSH 10.2p1 Ubuntu 2ubuntu3.5 (Ubuntu Linux; protocol 2.0)
Service Info: OS: Linux; CPE: cpe:/o:linux:linux_kernel
```

The banner is sent in clear text before encryption starts (`tshark -z follow,tcp,ascii,1`):

```
SSH-2.0-OpenSSH_10.2p1 Ubuntu-2ubuntu3.5
```

The Ubuntu package revision matters: distributions backport security fixes without changing the upstream
version, so vulnerability checks must use the package revision, not only "10.2p1".

## 7. Detection: host logs vs network

Target SSH journal for the scan period:

```
Nov 14 11:49:25 netstrike-target sshd-session[2217]: Connection closed by 192.168.56.10 port 39360
Nov 14 11:57:23 netstrike-target sshd-session[2226]: Accepted password for labadmin from 192.168.56.10 port 33272 ssh2
```

| Activity | Seen on the network | Seen in sshd logs |
|---|---|---|
| SYN scan, 11:13 | Yes (131,075 packets) | **No** - the handshake never completes, sshd is never involved |
| Version scan, 11:49 | Yes | Yes - connection closed without authentication |

Correlation: the source port `39360` appears both in the capture (TCP stream 1) and in the journal line,
linking the network event and the host event.

Open point: an SSH login at about 11:03 did not appear with `journalctl -u ssh`. To be checked against
`/var/log/auth.log` on Day 3.

## 8. Limits

- UDP not scanned. Internal view shows only loopback UDP services, so nothing is expected; to confirm later with `nmap -sU`.
- IPv6 not scanned (sshd also listens on `[::]:22`).
- OS detection (`-O`) not run.

## 9. Findings

| ID | Finding | Severity (lab context) | Follow-up |
|---|---|---|---|
| R-1 | SSH exposed with password authentication | Medium | Day 3 authentication test, Day 6 hardening |
| R-2 | Exact software version disclosed in banner | Low | Accepted (cannot be fully hidden); keep packages patched |
| R-3 | No host firewall: closed ports answer RST | Low | Day 6 UFW (ports should become `filtered`) |
| R-4 | SYN scans invisible in host logs | Detection gap | Day 4 Suricata |
