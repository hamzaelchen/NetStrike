# Networking notes — Day 1 quiz

Answers to the 7 questions postponed from Day 1, written now with the benefit of everything
observed across the lab (Days 1-6). Where useful, each answer is grounded in NetStrike's actual
setup rather than kept purely abstract.

## 1. What is a subnet mask, and what does it do?

A subnet mask marks which bits of an IP address identify the **network** and which bits identify
the **host** on that network. `255.255.255.0` (`/24`), used for `netstrike-lab`, means the first
24 bits (192.168.56) are the network portion and the last 8 bits are free for hosts — giving 254
usable addresses (`.1`-`.254`). A host compares its own address and the destination address
against the mask: if they land in the same network, the packet goes out directly on the local
segment; otherwise it has to be handed to a gateway. NetStrike-Kali (`192.168.56.10/24`) and
NetStrike-Target (`192.168.56.20/24`) share the same mask, which is exactly why they can reach
each other directly over the LAN Segment with no router involved.

## 2. What is a default gateway, and why did NetStrike deliberately have none?

A default gateway is the address a host sends traffic to when the destination isn't on its own
subnet — normally a router that forwards it onward, eventually to the internet. NetStrike's VMs
were configured with **no gateway at all** (`ip route` showing no default route), which was the
whole point: with no gateway, there is no path out of `netstrike-lab` to anywhere, including the
internet. This is what the isolation checks throughout the project (`8.8.8.8` unreachable, host
unreachable) were actually verifying — not a firewall blocking traffic, but the complete absence
of a route to send it on.

## 3. What is ARP, and what did it show in this lab?

ARP (Address Resolution Protocol) maps an IP address to the MAC address needed to actually
deliver a frame on a local Ethernet segment — IP addresses are used for routing decisions, but
delivery on the wire needs a hardware address. Before Kali could ping the target for the first
time, it had no entry for `192.168.56.20` and had to broadcast "who has this IP?"; once the
target replied, `ip neigh show` showed the entry move from incomplete to `REACHABLE`. The one
real ARP failure seen in the lab (`Destination Host Unreachable`) happened because the target
VM simply wasn't up yet to answer — not a network misconfiguration — and resolved itself once the
target finished booting and a new ARP request succeeded.

## 4. What do common error messages like "Destination Host Unreachable" and "Network is
   unreachable" actually mean?

- **Destination Host Unreachable** — the local host (or its gateway) got no ARP reply for the
  target's IP on its own subnet: as far as the sender can tell, nothing answered to that address
  (overlaps with ARP failures above).
- **Network is unreachable** — the sender has no route at all to the destination's network (no
  matching entry in its routing table, and no default gateway to fall back on). This is what
  showed up when an address was simply mistyped (`192.168.50.10`, `192.168.55.10` instead of
  `192.168.56.10`): there was no route to those made-up subnets, so the kernel refused to even
  send the packet rather than trying and failing to get a reply.

The distinction matters operationally: "unreachable (network)" is a local routing-table problem
(fix the destination or add a route), while "unreachable (host)" means routing worked fine but
nothing answered at the far end.

## 5. What is ICMP, and where did it appear in the project?

ICMP (Internet Control Message Protocol) carries control and diagnostic messages rather than
application data — `ping` is built on ICMP Echo Request/Reply, and routers/hosts also use it to
report problems (destination unreachable, TTL exceeded, etc.). In NetStrike, ICMP was the
isolation test itself: a successful `ping` between Kali and the target confirmed connectivity,
and a failed `ping 8.8.8.8` (no reply, no route) was the proof the lab had no path to the
internet. Later, fail2ban's own block action in Day 6 used ICMP too — the nftables rule rejects
blocked SSH connections with `icmp port-unreachable`, which is why a banned Kali saw `Connection
refused` rather than a silent timeout.

## 6. What is a hash, and where was it used (and misused) in this lab?

A hash is a one-way function that turns input data of any size into a fixed-size fingerprint;
the same input always produces the same hash, but the hash can't practically be reversed back
into the original input. Two concrete appearances in this project:

- **ISO integrity** — the Ubuntu Server ISO's SHA-256 hash was checked against the official
  `SHA256SUMS` before installing, to confirm the downloaded file wasn't corrupted or tampered
  with.
- **DVWA's weak password storage** — the SQL injection in Day 3 extracted the `users` table and
  found **unsalted MD5** password hashes, and two accounts sharing the exact same hash value
  (meaning they share the same password, visible immediately from the hash alone, without
  cracking anything). This is precisely why unsalted, fast hashing algorithms like raw MD5 are
  considered broken for password storage: identical passwords always produce identical hashes,
  leaking a pattern, and the hash itself can be brute-forced or looked up in precomputed tables
  far faster than a properly salted, slow hash (e.g. bcrypt/argon2) would allow.

## 7. What is an SSH host key, and why does it matter?

An SSH host key is a key pair the SSH server generates once and keeps permanently; the server
presents its **public** key to every client that connects, and the client is supposed to verify
it matches what it saw the first time (`~/.ssh/known_hosts`) before trusting the connection. Its
purpose is to let a client detect a man-in-the-middle: if an attacker intercepted the connection
and tried to proxy it with their own key, the client would see a different host key than expected
and refuse to connect (or warn loudly). In this lab, the host key wasn't the attack surface — the
brute-force and SQL injection attacks targeted application-layer authentication (password guessing,
unsanitized input), not the transport-layer identity check — but it's worth noting explicitly:
even with the account-level defenses added in Day 6 (fail2ban), a *host key* mismatch warning
should never be bypassed or cleared without first confirming why the key changed (VM rebuild,
legitimate reinstall, etc.), since silently accepting a new host key defeats the whole protection
it exists to provide.
