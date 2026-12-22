---
title: Run your first analysis
description: Try YEMU without a VM, detonate a harmless file in a real one, and read the report.
matches: "0.9.74"
---

You need [YEMU installed](/docs/install/) and, for a real run, [an analysis VM](/docs/prepare-a-vm/).

## Check the host

```bash
yemu doctor
```

It checks the dependencies for this host: QEMU, acceleration, libvirt and your groups, among others. Fix anything it reports first; [Troubleshooting](/docs/troubleshooting/) covers the common cases.

## Try it without a VM

The `mock` backend returns canned responses, so you can look around the app and the command line without a hypervisor. Its results say nothing about the file.

```bash
yemu analyze sample.bin --backend mock
```

## Detonate a file

Start with something harmless, such as a short script of your own, to see that the VM, the snapshot and the network isolation work.

```bash
yemu analyze sample.bin                                       # the default VM and snapshot
yemu analyze sample.bin --pcap                                # also capture the guest's traffic
yemu analyze invoice.exe --vm win11-clean                     # a Windows sample on a Windows VM
yemu analyze slow.exe --vm win11-clean --wait 600             # let it run for up to 10 minutes
```

The default VM is `ubuntu-clean` and the default snapshot `clean-baseline`. Both are in the `[vm]` section of the [configuration](/docs/configuration/#vm).

In the desktop app, open **Analyze**, drop the file on the page, pick the VM and press **Start analysis**. The stage tracker shows each step as it runs.

Before every run YEMU checks the VM's network interfaces. If one can reach your LAN or the internet, the run aborts. See [Safety](/security/#safety) for the one exception you can turn on.

## Read the report

```bash
yemu reports           # recent analyses, with their IDs
yemu report 12         # one analysis and its events, as JSON
yemu export 12         # a one-file HTML report
```

In the app, the report opens from the result card or from **History**. Start with **Why this verdict**: it lists every finding that added to the score. [Scoring](/docs/scoring/) explains the points, and [What a run records](/docs/what-a-run-records/) explains the other tabs.

A `clean` verdict means nothing was observed, not that the file is safe.

## Status and exit codes

Each analysis ends with a status:

| Status | Meaning |
|---|---|
| `completed` | The run finished |
| `failed` | The VM couldn't be prepared safely, or the run hit an error. The report's banner shows the reason |
| `timeout` | It hit `[analysis].timeout`; the verdict is based on partial results |
| `interrupted` | YEMU was killed mid-run, or you pressed **Stop and kill** |

`yemu analyze` also sets an exit code for scripts and pipelines:

| Code | Meaning |
|---|---|
| 0 | Done; the verdict is `clean` or `suspicious` |
| 3 | Done; the verdict is `malicious` |
| 4 | The analysis `failed` or hit its `timeout`; the verdict is based on partial results |
| 1 or 2 | It couldn't start (bad sample, no backend, database error) |
