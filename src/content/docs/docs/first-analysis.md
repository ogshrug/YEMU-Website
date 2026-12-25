---
title: Run your first analysis
description: Try YEMU without a VM, detonate a harmless file in a real one, and read the report.
matches: "0.9.77"
---

You need [YEMU installed](/docs/install/) and, for a real run, [an analysis VM](/docs/prepare-a-vm/).

## Check the host

```bash
yemu doctor
```

This checks QEMU, acceleration, libvirt and the rest. Fix what it reports before you go on. [Troubleshooting](/docs/troubleshooting/) has the common problems.

## Try it without a VM

The `mock` backend lets you look around without a VM. It makes its results up, so they say nothing about your file.

```bash
yemu analyze sample.bin --backend mock
```

## Detonate a file

Start with something harmless, like a short script of your own, to see that everything works.

```bash
yemu analyze sample.bin                                       # the default VM and snapshot
yemu analyze sample.bin --pcap                                # also capture the guest's traffic
yemu analyze invoice.exe --vm win11-clean                     # a Windows sample on a Windows VM
yemu analyze slow.exe --vm win11-clean --wait 600             # let it run for up to 10 minutes
```

The default VM is `ubuntu-clean` and the default snapshot `clean-baseline`. Both are in the `[vm]` section of the [configuration](/docs/configuration/#vm).

In the app, open **Analyze**, drop the file on the page, pick the VM and press **Start analysis**.

Before every run YEMU checks that the VM can't reach your network or the internet. If it can, the run stops there. [Safety](/security/#safety) has the one exception you can turn on.

## Read the report

```bash
yemu reports           # recent analyses, with their IDs
yemu report 12         # one analysis and its events, as JSON
yemu export 12         # a one-file HTML report
```

In the app, press **Open report** when the run is done, or find it later in **History**. Start with **Why this verdict**, which lists everything that added to the score. [Scoring](/docs/scoring/) explains the points and [What a run records](/docs/what-a-run-records/) the other tabs.

`clean` means YEMU saw nothing suspicious. The file could still be dangerous.

## Status and exit codes

Each analysis ends with a status:

| Status | Meaning |
|---|---|
| `completed` | The run finished |
| `failed` | The VM couldn't be prepared safely, or the run hit an error. The report's banner shows the reason |
| `timeout` | It ran into `[analysis].timeout`. The verdict covers what was recorded until then |
| `interrupted` | YEMU was killed mid-run, or you pressed **Stop and kill** |

`yemu analyze` also sets an exit code for scripts and pipelines:

| Code | Meaning |
|---|---|
| 0 | Done; the verdict is `clean` or `suspicious` |
| 3 | Done; the verdict is `malicious` |
| 4 | The analysis `failed` or hit its `timeout`; the verdict is based on partial results |
| 1 or 2 | It couldn't start (bad sample, no backend, database error) |
