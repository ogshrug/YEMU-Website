---
title: Real internet for one run
description: Give one sample the real internet through your own Tor, proxy or VPN, and what stops it from reaching anything else.
matches: "0.9.78"
---

Some malware does nothing until it can talk to its real servers. For those, you can give a single run the real internet through your own Tor, proxy or VPN:

```bash
yemu analyze sample.exe --vm win11-clean --internet tor
```

In the app, choose it under **Internet** on the Analyze page. YEMU asks you to confirm, and **Stop internet** cuts it off at any time. You choose it again for every run, because it's never saved as a setting. It needs the QEMU backend.

**This is live malware on the real internet.** It can download more malware, send out whatever is in the VM and attack the sites it can reach. The people behind it can see that it ran. The limits below reduce the damage it can do, but they don't make it harmless. Check that the law where you live allows this, and that your Tor, proxy or VPN provider does too.

## How it works

The analysis VM has one network cable, and it goes to a second, throwaway VM called the gateway. The gateway can't reach the internet either. All it can do is hand each connection to YEMU on your computer. YEMU checks the connection and then makes it through Tor, the proxy or the VPN.

### Your address stays hidden

Before the run, YEMU checks that the exit works and hides you. For Tor, it asks the Tor Project. For a VPN or proxy, it asks Cloudflare which address the internet sees, and compares that with your normal one. If they're the same, or the exit doesn't work, the sample isn't started.

During the run it checks again every 5 seconds. If the exit fails, or the gateway VM stops, every connection is closed and no new ones are allowed. VPN connections are tied to the VPN's network adapter, so they fail when the VPN drops and never fall back to your normal connection.

### What it can connect to

Only public addresses. Your computer, your network and private addresses are refused, even when a public-looking name leads to them.

Ports 80 and 443 are open. Mail, Windows file sharing, telnet, remote desktop and VNC are always blocked. For any other port the app asks you, and the command line refuses.

Only TCP gets out. Ping, IPv6 and UDP go nowhere. YEMU does the DNS lookups itself, over HTTPS through the exit.

### Limits

| Limit | Most allowed |
|---|---|
| Connections per minute | 60 |
| Different addresses | 30 |
| Sent | 20 MB |
| Received | 200 MB |

Go over any of these and the internet is cut for the rest of the run. The report says when that happened.

Some things only slow down: more than 10 connections open at once, or more than 1 MB sent per second. After 120 names looked up in a minute, further lookups get no answer.

Nothing gets out before the sample starts. The guest's own updates and telemetry (Windows Update, Defender, Edge, apt, snap) get no answer, so they don't eat into the limits. You can change that list with `refuse_names`. Anything else Windows or Ubuntu does by itself does count.

## In the report

You get the exit that was used, every name and connection the sample asked for, whether it was allowed, and how much was sent each way. HTTPS isn't decrypted in these runs.

Expect the sample to start about a minute later than usual, because the gateway has to boot first. It uses 1 GB of memory.

## Set it up

Set your exits on the **Fake internet** page or in the config. Tor has to be running already. The Tor service listens on port 9050 and Tor Browser on 9150.

Connect a VPN before you start the run. `vpn` is the name of its network adapter. The **Fake internet** page lists the ones that are connected, and so does `--internet vpn` when you haven't set one. The VPN has to carry your internet traffic. Tailscale, for example, only does that with an exit node.

```toml
[internet]
tor_proxy = "socks5://127.0.0.1:9050"
proxy = ""                # socks5://host:port or http://host:port
vpn = ""                  # e.g. "wg0" or "ProTUN" (Proton VPN)
```
