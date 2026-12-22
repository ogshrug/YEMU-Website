---
title: YEMU documentation
description: What YEMU does, how a run works, and where to find everything in these docs.
matches: "0.9.75"
---

YEMU runs a suspicious file in a virtual machine on your own computer and writes down what the file does. You get a report, a score from 0 to 100 and a verdict. It works on Linux and Windows, as a desktop app or from the command line with `yemu`.

## Start here

1. [Install YEMU](/docs/install/) and QEMU, then run `yemu doctor` to check your computer.
2. [Build an analysis VM](/docs/prepare-a-vm/) with `yemu vm create`.
3. [Run your first analysis](/docs/first-analysis/).

Read [Safety and privacy](/security/) before you open real malware.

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

Every run starts from the clean snapshot. If YEMU can't go back to it, or the VM doesn't boot or answer, the run is marked `failed` and the sample is never started. The VM is switched off at the end, even if something crashed along the way.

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

YEMU is under the [Apache License 2.0](https://github.com/ogshrug/YEMU/blob/main/LICENSE). The source, issues and releases are on [GitHub](https://github.com/ogshrug/YEMU).
