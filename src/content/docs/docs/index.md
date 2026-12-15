---
title: YEMU documentation
description: What YEMU does, how a run works, and where to find everything in these docs.
matches: "0.9.61"
---

YEMU is a local malware analysis sandbox for Linux and Windows. It runs a sample inside a disposable QEMU virtual machine (KVM on Linux, Windows Hypervisor Platform on Windows), watches what it does, scans it with YARA, and gives it a 0–100 threat score and a verdict. It has a desktop app, the same on both platforms, and a command-line tool, `yemu`.

## Start here

1. [Install YEMU](/docs/install/) and QEMU, and check the host with `yemu doctor`.
2. [Prepare an analysis VM](/docs/prepare-a-vm/) with `yemu vm create`.
3. [Run your first analysis](/docs/first-analysis/).

Before you analyze real malware, read [Safety and privacy](/security/), and the threat model on the same page.

## How a run works

```text
 sample ──► static YARA scan + ELF/PE analysis (host, locked-down worker)
        │
        ├─► revert VM to "clean-baseline" snapshot ─► start VM ─► wait for qemu-guest-agent
        │
        ├─► inject sample into the guest ─► run as `analyst` under eBPF or strace (Linux)
        │                                   or Procmon and Sysmon (Windows), + PCAP
        │
        ├─► dump the guest's RAM (Volatility reads it on the host while the run goes on),
        │   in-guest YARA scan of the sample's live processes
        │
        ├─► collect eBPF / strace / Procmon / Sysmon logs, PCAP ─► parse behaviour & network IOCs
        │
        ├─► disk diff (file list before vs after) ─► copy out dropped programs
        │                                           ─► YARA + intel hash lookup
        │
        └─► threat score + verdict ─► SQLite + JSON/PDF report ─► stop VM
                                     (export: HTML, STIX 2.1, MISP)
```

A sample never runs on a dirty VM: if the snapshot revert, the boot, the guest agent or the injection fails, the analysis is marked `failed` before anything executes. The VM is always powered off at the end, even after a crash.

## Find your way around

| You want to | Read |
|---|---|
| Use the app or the command line | [Desktop app](/docs/desktop-app/), [Command line](/docs/command-line/) |
| Analyze Windows programs | [Windows 11 guests](/docs/windows-guests/) |
| Work in the VM yourself, or have attachments and dialogs clicked for you | [Interactive sessions](/docs/interactive-sessions/) |
| Analyze a link or a password-protected archive | [Analyze a URL](/docs/urls/), [Archives](/docs/archives/) |
| Share results or find earlier ones | [Exports](/docs/exports/), [Search and similar samples](/docs/search/) |
| Know why a sample got its score | [Scoring](/docs/scoring/), [What a run records](/docs/what-a-run-records/) |
| Change a setting | [Configuration](/docs/configuration/) |
| Fix a problem | [Troubleshooting](/docs/troubleshooting/) |

## License

YEMU is licensed under the [Apache License 2.0](https://github.com/ogshrug/YEMU/blob/main/LICENSE). Its source, issues and releases are on [GitHub](https://github.com/ogshrug/YEMU).
