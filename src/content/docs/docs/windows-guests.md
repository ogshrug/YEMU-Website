---
title: Windows 11 guests
description: Build and use a Windows 11 analysis VM, restart it mid-run, and see what Procmon and Sysmon record.
matches: "0.9.75"
---

```bash
yemu vm create win11-clean --distro windows --ram 6144 --cpus 4   # --iso <your Windows 11 ISO> to skip the download
yemu vm create win11-25h2 --distro windows --windows-version 25H2 # an older build
```

This downloads the 90-day evaluation of Windows 11 Enterprise, checks it and installs it without asking you anything. It takes 30 to 90 minutes, and `yemu vm start <name> --console` shows how it's going.

You get **26H2** (build 26300, about 8 GB) by default. For an older one, use `--windows-version 25H2` or `24H2` (7 GB and 5 GB), or choose it in the app's **Create VM** window. The download is kept for next time. Each YEMU release has a fixed list of builds, since Microsoft doesn't let scripts look for new ones.

## What gets installed

Setup skips the TPM, Secure Boot and RAM checks. It makes a local administrator called `analyst` that signs in by itself with a random password, and installs the QEMU guest agent.

The tools YEMU needs go in `C:\yemu-tools`: Process Monitor, Sysmon, YARA and a small Python for the fake internet. Every download has to match a known SHA-256. Microsoft replaces Process Monitor and Sysmon at the same address, so when a new version comes out, creating a Windows VM stops with an error until YEMU is updated for it.

Defender's scanning and Windows Update are turned off. Windows is also set not to stop at the recovery screen after being switched off in the middle of a run.

Then YEMU removes what makes noise in the background. That covers apps like Xbox, Teams and Clipchamp, OneDrive, search indexing, telemetry and Edge's updater. The VM settles sooner and sends less traffic of its own. Edge, PowerShell, .NET and the print spooler stay, because samples expect them. To keep everything, use `--keep-bloat` or untick it in Create VM.

On WHPX, QEMU crashes when Windows restarts itself, so YEMU lets QEMU exit and starts the VM again.

## When the evaluation expires

You have 90 days from the install. Going back to the snapshot doesn't reset the clock, and once it runs out Windows shuts itself down every hour.

`yemu doctor`, `yemu vm list` and the VMs page warn you when fewer than 14 days are left. Build the VM again then, or install from your own licensed ISO with `--iso`. YEMU doesn't warn about those.

For VMs built before 0.9.72, YEMU counts from the day the VM's folder was made. That only works on the QEMU backend, and on Linux only if the file system keeps that date.

## How a sample runs

The sample runs on the desktop as `analyst`, with limited rights, while Procmon records. YEMU opens each type with the program Windows would use: `rundll32` for a DLL, and the usual ones for PowerShell, batch, JScript, VBScript, HTA and MSI files.

Only the sample and the processes it started are kept from the Procmon log. YEMU scores autostart keys and folders, Windows tools that malware likes to use (`vssadmin`, `certutil`, `schtasks` and others), access to saved browser passwords and other credentials, and files deleted outside temp folders.

### The fake internet on Windows

Linux can redirect all traffic to the fake internet, and Windows can't. So YEMU adds the fake addresses to the guest's network card, points DNS at the fake server and listens there. Anything that looks up a name ends up at the fake internet. If you leave `tcp_ports` empty, Windows answers on 43 ports that malware often uses, where Linux answers on all of them.

A Windows guest's clock is often hours off. YEMU measures the difference when the run starts and corrects the recorded times.

## Sysmon

Sysmon runs next to Procmon and catches things Procmon doesn't: code injected into a process that was already running, access to lsass.exe (where Windows keeps passwords), a program replaced in memory, DNS queries and unsigned modules. These go in the report and count towards the score. Opening lsass.exe is enough on its own.

It's also how the live view knows about new processes, usually within a few seconds. Those live events are only a preview.

A sample with full administrator rights could stop Sysmon or clear an event log. YEMU checks for that at the end and reports it. VMs made before 0.9.40 don't have Sysmon, so YEMU installs it at the start of each run, which takes about 5 seconds.

## Connections to hard-coded addresses

If a sample connects straight to an IP address, it never asks DNS and the fake internet doesn't hear about it. YEMU finds these attempts in Windows' firewall log, along with the process that made them, and scores each one as a network connection. What happens next depends on `[fakenet].unknown_ips`.

With `ask`, the default, the app shows a window with these choices:

- **Fake answer** lets the fake internet take over that address and port.
- **Real internet via proxy** makes that one connection for real. You only see it if `relay_proxy` is set and the address is public.
- **Let it fail** leaves the connection unanswered. The same happens if you close the window or don't answer within 60 seconds.

The sample keeps trying while you decide, or gives up. The command line can't ask, so there `ask` works like `fail` and prints a hint.

`answer` sends every such connection to the fake internet, and `fail` leaves them all unanswered.

### If you choose the real internet

The VM stays isolated. YEMU makes that one connection from your computer, through your proxy, and passes the data along. It only connects to addresses and ports you approved in that run, and only public ones, so never your computer or your network. The sample's server will see the proxy's address, so use one you're happy to show it. The report lists every connection made this way and how much was sent.

## Restarting Windows

Some malware only sets itself to start at the next sign-in, and does nothing until then. To see what happens, use `yemu analyze --reboot`, tick **Restart Windows once** in Settings or set `[analysis].reboot`.

YEMU runs the sample as usual, restarts Windows, waits for `analyst` to be signed in and records for another 120 seconds (`[analysis].reboot_wait`). It looks for the programs and scripts the sample left behind, and for anything it added to autostart.

If one of them starts, the report says **Started again after the reboot** and it weighs heavily in the score. Processes from after the restart have an `r` in front of their number, because Windows uses the numbers again. If the sample restarts Windows itself, YEMU follows that in the same way.

Memory forensics looks at the guest after the restart. The time limit for the run grows to fit the extra wait.

## Microsoft Defender

Defender is off by default, because it would remove the sample before it runs. To see how a sample behaves with Defender on, turn on **Defender real-time protection** or **Defender scans the sample** in Settings, or pass `--defender on --defender-scan on`. Anything Defender finds is in the report as `Defender: <threat>` and counts towards the score.

Windows' Tamper Protection is on in a new install, and only a person can turn it off. While it's on, real-time protection stays on whatever YEMU asks for, and YEMU warns you about it. To turn real-time protection off for good, open the VM's console, turn off Tamper Protection in Windows Security and take the snapshot again. Scanning can always be switched.

## Other VM commands

`yemu vm list`, `yemu vm start <name> [--console]`, `yemu vm stop <name>` and `yemu vm delete <name> --yes` work as they do for Linux VMs.

On the QEMU backend, `--console` starts the VM in its own window. If the VM is already running, use **Console** on the app's VMs page.
