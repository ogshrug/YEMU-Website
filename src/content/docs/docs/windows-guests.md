---
title: Windows 11 guests
description: Build and use a Windows 11 analysis VM, restart it mid-run, and see what Procmon and Sysmon record.
matches: "0.9.74"
---

```bash
yemu vm create win11-clean --distro windows --ram 6144 --cpus 4   # --iso <your Windows 11 ISO> to skip the download
yemu vm create win11-25h2 --distro windows --windows-version 25H2 # an older build
```

YEMU downloads the newest Windows 11 Enterprise 90-day evaluation it knows, **26H2** (build 26300, about 8 GB, cached), checks its SHA-256 and installs it unattended. `--windows-version 25H2` or `24H2` installs an older build (7 GB and 5 GB); the desktop app's **Create VM** dialog has the same choice. Microsoft's Evaluation Center doesn't let scripts look for new builds, so each YEMU release pins the ones it knows, and a weekly check makes sure the links still work. This takes 30 to 90 minutes; `yemu vm start <name> --console` shows the progress. The install:

- bypasses the TPM, Secure Boot and RAM checks, creates a local `analyst` administrator with a random password that logs in by itself, and installs the virtio-win guest tools (the QEMU guest agent). On qemu the VM uses SATA and e1000e, which Windows supports without extra drivers.
- copies `Procmon64.exe`, `Sysmon64.exe` (installed with YEMU's configuration, `yemu/guest/sysmon.xml`) and `yara64.exe` (the same YARA version as the host, so it loads the host's compiled rules) into `C:\yemu-tools`, installs the Visual C++ runtime that YARA needs, and Python's embeddable build for the fake internet. Every one of these downloads (and virtio-win) is pinned to one version and its SHA-256: a file that doesn't match is refused. Microsoft replaces Process Monitor and Sysmon at the same URL, so when it ships a new one, Windows provisioning stops with a clear error until a YEMU update pins it (a weekly CI job watches for this).
- turns off Defender's scanning (and excludes every drive, in case Tamper Protection keeps it on) and Windows Update, and sets the boot policy so a VM powered off mid-run never stops at the recovery screen.
- runs `yemu/guest/windows-debloat.ps1` (skip it with `--keep-bloat`, or untick it in Create VM): removes consumer apps (Xbox, Teams, Clipchamp, widgets...), turns off background services and maintenance tasks (search indexing, SysMain, telemetry, error reporting, Edge's updater), sets policies against telemetry, Edge preloading and OneDrive, and uninstalls OneDrive. The VM settles faster after boot and makes far less background traffic of its own. Edge, PowerShell, .NET and the print spooler stay, because samples expect them. Then it isolates the VM and takes `clean-baseline` like the Linux ones.
- on WHPX, uses a vendor-neutral x86-64-v2 CPU model with XSAVE/AVX/AES, and starts the VM again whenever Windows reboots: QEMU's WHPX support crashes on a guest-initiated reset, so Windows VMs run with `-no-reboot`.

## When the evaluation expires

The evaluation expires after 90 days, counted from the install: reverting to the snapshot doesn't reset it. Once it has run out, Windows shuts itself down every hour. YEMU remembers when it built each VM and warns in `yemu doctor`, `yemu vm list` and the VMs page when fewer than 14 days are left. Rebuild the VM then, or install from your own licensed ISO with `--iso` (YEMU doesn't warn about those). A VM built before 0.9.72 counts from the day its folder was made (QEMU backend; on Linux only where the file system keeps that date).

## How a sample runs

During an analysis the sample runs as `analyst` with a limited token, in the desktop session, through a one-off scheduled task, while Procmon records. Executables, DLLs (`rundll32 ,#1`), PowerShell, batch, JScript/VBScript, HTA and MSI files are each opened with their usual host.

YEMU keeps only the sample's process tree from the Procmon log, and scores autostart registry keys and folders, LOLBins (`vssadmin`, `certutil`, `schtasks`...), browser and credential stores, and deletions outside temp folders.

### The fake internet on Windows

The fake internet works on Windows guests too, with one difference: Windows has no equivalent of nft to redirect traffic, so YEMU adds the fake addresses to the guest's network card, points its DNS at the fake server and listens on those addresses. Anything that looks up a name reaches it, and Procmon records the connection. When `tcp_ports` is empty Windows answers 43 ports malware commonly uses rather than every port.

A Windows guest's clock is often hours off (it reads the hardware clock as local time), so YEMU measures the difference at the start of the run and corrects the fake internet's, Procmon's and Sysmon's times to the host's, which the firewall records and PCAP use.

## Sysmon

Sysmon runs alongside Procmon:

- **Live**: while the sample runs, YEMU reads Sysmon's event log about once a second and shows the sample's processes in the progress log as they start, usually within a few seconds (the guest is busy then). Live events are a preview, not stored or scored.
- **What only Sysmon sees** goes into the report and the score: a thread started in a process that was running before the sample (code injection), lsass.exe opened (credential theft, decisive on its own), a process image replaced in memory (hollowing), DNS queries, and unsigned modules loaded. Procmon stays the record for processes, files and the registry.
- **Logging stopped**: a sample that reaches a full token can stop Sysmon or clear an event log. YEMU checks at the end of the run and reports it as a finding.
- VMs made before 0.9.40 get Sysmon at the start of each run (about 5 seconds), from the same pinned download.

## Connections to hard-coded addresses

A sample that connects to a hard-coded address skips DNS, so the fake internet never hears about it. YEMU watches Windows' firewall audit log during the run, which records every connection attempt along with the process that made it, including ones that fail. Each attempt is scored as a network connection. What happens next depends on `[fakenet].unknown_ips`:

- `ask` (the default): the desktop app asks you in a pop-up window, whichever page you're on, and while it waits the sample keeps retrying (or gives up):
  - **Fake answer**: the fake internet takes over that address and port.
  - **Real internet via proxy**: shown only when `relay_proxy` is set and the address is public.
  - **Let it fail**: the connection stays unanswered. This is also what happens if you close the window or don't answer within 60 seconds (it counts down).

  The CLI can't ask, so there `ask` acts like `fail` and prints a hint.
- `answer`: the fake internet takes every such address without asking.
- `fail`: those connections are left unanswered.

With the real internet, the VM stays isolated. The fake internet in the guest passes that one connection to YEMU on the host through a port QEMU forwards *into* the guest, and YEMU makes the outgoing connection through your proxy. YEMU connects only to addresses and ports you approved during that run, and only public ones, never the host or your LAN. Use a proxy or VPN you're happy for the sample's server to see, because that server will see its address. Every relayed connection is in the report, with the bytes sent each way.

## Restarting Windows

Persistence only shows itself when Windows starts again: a Run key, a file in the startup folder or a logon task does nothing until the next logon. With `yemu analyze --reboot` (or **Restart Windows once** in Settings, `[analysis].reboot`), YEMU waits for the sample as usual, then:

1. stops Procmon, so its log is written out, and restarts Windows;
2. once the analyst has logged on again, starts a second Procmon log and the fake internet, and watches for `[analysis].reboot_wait` seconds (default 120);
3. follows that second log from what the sample left behind: the programs and scripts it wrote, and the programs named in the autostart registry values it set. A process whose command line names one of them counts as the sample's, even though Explorer or the task scheduler started it.

Anything that starts again is a strong finding, **Started again after the reboot: ...**, and its events join the rest of the report (their PIDs show as `r<pid>`, since Windows reuses the numbers). A restart the sample causes itself is followed the same way. On WHPX, QEMU exits when the guest restarts and YEMU starts it again; the packet capture carries on and is joined into one file. The run's time limit grows by the restart and the extra wait. Memory forensics and the in-guest memory scan look at the guest after the restart.

## Microsoft Defender

Defender is off for analyses by default, so it can't quarantine the sample before it runs. To see how a sample behaves against an active Defender, turn on **Defender real-time protection** and/or **Defender scans the sample** in Settings (or pass `--defender on --defender-scan on` to `yemu analyze`).

YEMU then waits for Defender's service in the guest, applies the settings, and adds anything Defender detects to the report as a `Defender: <threat>` hit that counts towards the score.

Windows' Tamper Protection is on in a fresh install, and only a person can turn it off, in Windows Security. While it's on, real-time protection stays on whatever YEMU asks, and YEMU warns you when that happens. Scanning can always be switched. To get real-time protection truly off, turn off Tamper Protection in the VM's console and take the snapshot again.

## Other VM commands

`yemu vm list`, `yemu vm start <name> [--console]`, `yemu vm stop <name>` and `yemu vm delete <name> --yes`. On the qemu backend `--console` starts the VM in a window of QEMU's own. For a VM that's already running without one, use **Console** on the app's VMs page, which draws the screen itself; on Linux hosts `--console` also opens a VNC viewer on the VM's unix socket if one is installed.
