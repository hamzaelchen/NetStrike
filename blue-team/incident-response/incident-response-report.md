# Day 6 — Defense and incident response

- **Date:** 2026-12-03
- **Target:** NetStrike-Target (192.168.56.20)
- **Attacker:** NetStrike-Kali (192.168.56.10)
- **Scope:** Close the detection -> response loop opened in Day 4 (Suricata detected the SSH
  brute-force attack but took no action on it). Deploy an automated containment control
  (fail2ban) and verify it actually blocks the attacker, not just logs the attempt.

## Objective

Day 4 proved Suricata could **detect** the SSH brute-force attack (`ET SCAN LibSSH Based Frequent
SSH Connections Likely BruteForce Attack`), but detection alone does not stop an attacker. Day 6
adds the missing **response** step: an active control that automatically bans an IP address after
repeated failed SSH authentication attempts, and a short incident-response runbook describing how
such an alert should be handled end to end.

## Installation and configuration — fail2ban

fail2ban was installed on NetStrike-Target:

```bash
sudo apt install -y fail2ban
```

![Installation de fail2ban](img/fail2ban-install.png)

A local jail was defined in `/etc/fail2ban/jail.local`, scoped to the SSH service and reading
directly from the systemd journal (Ubuntu 26.04 logs via journald rather than a flat
`/var/log/auth.log` file):

```ini
[sshd]
enabled = true
backend = systemd
maxretry = 3
findtime = 120
bantime = 600
```

- `maxretry = 3` — ban after 3 failed authentication attempts
- `findtime = 120` — within a 2-minute sliding window
- `bantime = 600` — the ban lasts 10 minutes, then is lifted automatically

After fixing an initial typo (`[ssh]` instead of `[sshd]`, which left the jail filter unresolved),
the jail started cleanly:

![Jail sshd actif, 0 IP bannie](img/jail-sshd-active.png)

## Attack replayed

The Day 3/4 SSH brute-force attack was replayed from Kali with Hydra, using a short list of
invalid passwords so several authentication failures would occur quickly, inside the 2-minute
`findtime` window:

```bash
hydra -l labadmin -P /tmp/badpass.txt ssh://192.168.56.20 -t 1
```

![Hydra rejoue l'attaque brute-force](img/hydra-bruteforce-replay.png)

## Detection confirmed — ban triggered

On the target, `fail2ban-client` showed the attacker's IP banned after it crossed the retry
threshold:

```bash
sudo fail2ban-client status sshd
```

![fail2ban a banni l'IP de l'attaquant](img/fail2ban-ban-status.png)

## Containment verified from the attacker's side

From Kali, a further SSH connection attempt was refused outright rather than reaching the
password prompt:

```
ssh labadmin@192.168.56.20
ssh: connect to host 192.168.56.20 port 22: Connection refused
```

![Connexion SSH refusée depuis Kali](img/ssh-blocked-from-kali.png)

## Underlying mechanism — nftables

Ubuntu 26.04's fail2ban uses an **nftables** backend rather than legacy iptables chains. The
actual blocking rule:

```bash
sudo nft list ruleset | grep -i f2b -A 10
```

```
table inet f2b-table {
    set addr-set-sshd {
        type ipv4_addr
        elements = { 192.168.56.10 }
    }
    chain f2b-chain {
        type filter hook input priority filter - 1; policy accept;
        tcp dport 22 ip saddr @addr-set-sshd reject with icmp port-unreachable
    }
}
```

![Règle nftables créée par fail2ban](img/nftables-f2b-rule.png)

This explains the exact client-side symptom: a `reject ... icmp port-unreachable` rule produces
a TCP RST, which the SSH client reports as `Connection refused` — not a silent timeout, which is
what a plain `DROP` rule would have produced.

## Full ban/unban cycle (fail2ban.log)

The log confirms the complete automated lifecycle: ban, automatic unban after the 10-minute
`bantime` elapsed, renewed failed attempts, and a second ban — all without any manual
intervention:

```
19:40:14  NOTICE  [sshd] Ban 192.168.56.10
19:50:13  NOTICE  [sshd] Unban 192.168.56.10
19:51:16  INFO    [sshd] Found 192.168.56.10
19:51:29  INFO    [sshd] Found 192.168.56.10
19:51:40  INFO    [sshd] Found 192.168.56.10
19:51:40  NOTICE  [sshd] Ban 192.168.56.10
```

![Cycle Ban / Unban / Ban dans fail2ban.log](img/fail2ban-log-ban-unban-cycle.png)

## Incident response runbook — SSH brute-force alert

A short, reusable runbook for handling this alert class going forward:

| Step | Action |
|---|---|
| **1. Detect** | Suricata alert `ET SCAN LibSSH Based Frequent SSH Connections Likely BruteForce Attack` (or repeated `SURICATA SSH invalid banner`) appears in `eve.json` / the dashboard, or fail2ban logs a `Found` entry for an IP. |
| **2. Triage** | Confirm the source IP is not a known administrator (check `src_ip` against an allowlist). Check how many attempts occurred and over what time window. |
| **3. Contain** | fail2ban automatically bans the IP for 10 minutes once it crosses 3 failed attempts in 2 minutes (`sudo fail2ban-client status sshd` to confirm). For a manual response, an analyst can ban immediately: `sudo fail2ban-client set sshd banip <ip>`. |
| **4. Eradicate / Verify** | Confirm no successful authentication occurred during the attack window (`sudo journalctl -u ssh.service \| grep Accepted`). If a login did succeed, treat as a confirmed compromise, not just an attempted one, and escalate (rotate credentials, inspect the account's activity). |
| **5. Recover** | Ban expires automatically after `bantime`; if the attack resumes, the cycle repeats automatically (see log above). To shorten or extend containment: `sudo fail2ban-client set sshd bantime <seconds>` for future bans, or `unbanip <ip>` to lift one early once confirmed safe. |
| **6. Document** | Record the source IP, timestamps, number of attempts, and whether any authentication succeeded, alongside the corresponding Suricata alert for cross-reference. |

## Recommendations

- Current scope was intentionally limited to **detection -> containment for SSH brute-force**;
  a UFW/default-deny firewall policy was considered but deliberately not added in this lab, to
  avoid risking an accidental SSH lockout on a single-admin-access VM with no out-of-band console
  recovery plan documented yet.
- In a real deployment, the banned-IP list and ban events should feed the Day 5 dashboard (an
  "active defenses" panel) so alert and response are visible side by side.
- `bantime` could be made incremental (`bantime.increment = true`) so repeat offenders face
  longer bans on each subsequent violation, rather than a fixed 10 minutes every time.

## Conclusion

Day 6 closed the loop opened by Day 4: an attack that Suricata could only observe is now actively
disrupted. The brute-force attack was replayed end to end — attack, automatic detection by
fail2ban, containment via an nftables rule, verified blocking from the attacker's own terminal,
and an automatic, logged ban/unban/re-ban cycle requiring no manual intervention.
