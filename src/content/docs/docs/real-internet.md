---
title: Real internet for one run
description: Give one sample the real internet through your own Tor, proxy or VPN, and what stops it from reaching anything else.
matches: "0.9.74"
---

Some malware does nothing without its real servers. A run can have the real internet, through **your own Tor, proxy or VPN**:

```bash
yemu analyze sample.exe --vm win11-clean --internet tor
```

or pick it under **Internet** on the Analyze page. It is off by default, chosen for one run at a time and never saved as a setting. The app asks you to confirm, and **Stop internet** cuts it off during the run. It needs the QEMU backend.

**This is live malware on the real internet.** It can download more malware, send out whatever is in the VM and abuse the sites it can reach, and its operators can see that it ran. The limits below make that smaller, not harmless. Check that your Tor, proxy or VPN provider and the law where you live allow it.

## How it works

The analysis VM's only network card is a private cable to a second, throwaway VM, the gateway. The gateway has no way out either. It can only hand each connection to YEMU on your computer, which checks it and makes it through Tor, the proxy or the VPN:

- **Never your own address.** If the exit doesn't work, the sample isn't started. It's checked every 5 seconds during the run; when it fails, every open connection is closed and nothing new is allowed. For Tor, the Tor Project confirms first that it really is Tor. For a VPN, every connection is tied to the VPN's network adapter, so it fails when the VPN drops and never takes the normal way; before the run YEMU asks Cloudflare which address the internet sees through the VPN and through your normal connection, and refuses a VPN that shows your own. A proxy is checked the same way, so one on this computer that has no way out of its own is refused. If the gateway VM stops during the run, the internet is cut too.
- **Only public addresses.** Your computer, your network and private addresses are refused, also when a name leads to them.
- **Ports.** 80 and 443 are allowed. Mail, Windows file sharing, telnet, remote desktop and VNC are always refused. For others the app asks you, and the command line refuses them.
- **TCP only.** UDP (except DNS lookups, which YEMU makes over HTTPS through the exit), ping and IPv6 go nowhere.
- **Limits per run.** 60 connections a minute, 30 different addresses, 20 MB sent, 200 MB received. Past any of them the internet is cut for the rest of the run, and the report says so. At most 10 connections are open at once and 1 MB is sent per second; more has to wait, and more than 120 names looked up in a minute get no answer. Nothing gets out before the sample starts. The guest system's own updates and telemetry (Windows Update, Defender's definitions, Edge, apt, snap) get no answer, so they don't use up the limits; `refuse_names` in the config is that list. Anything else Windows or Ubuntu does by itself counts.

## In the report

The report shows the exit, every name and connection asked for, whether it was allowed, and the bytes each way. HTTPS isn't decrypted in these runs. The sample starts about a minute later, because the gateway boots first (it uses 1 GB of memory).

## Set it up

Set the exits on the **Fake internet** page or in the config. Tor must already be running: the Tor service listens on port 9050, Tor Browser on 9150.

A VPN must be connected before you start the run. `vpn` is the name of its network adapter: the **Fake internet** page lists the ones that are connected, and `--internet vpn` without one names them. It must carry internet traffic, which Tailscale, for example, only does with an exit node.

```toml
[internet]
tor_proxy = "socks5://127.0.0.1:9050"
proxy = ""                # socks5://host:port or http://host:port
vpn = ""                  # e.g. "wg0" or "ProTUN" (Proton VPN)
```
