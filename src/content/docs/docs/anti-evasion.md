---
title: Anti-evasion
description: How YEMU makes common sandbox checks harder to pass, and what a sample can still see.
matches: "0.9.75"
---

Some malware checks whether it's in a sandbox, and does nothing if it thinks it is. YEMU makes the usual checks harder to pass.

## The hardware looks like a PC

With the QEMU backend and `[qemu].disguise` on (the default), the VM describes itself as an ordinary office PC. Its firmware, board, processor and memory have normal names, and its serial number stays the same for each VM. It also lists the caches, ports, slots, sensors and fans that a desktop has and QEMU leaves out.

On Windows guests the disk isn't called `QEMU HARDDISK`. If your computer uses WHPX, the guest also sees your own processor's name in place of `QEMU Virtual CPU`.

Some of this only applies to newer VMs. VMs made since 0.9.14 have an Intel network card address. Windows VMs made since 0.9.69 have a 128 GB disk, because samples take anything under 80 GB for a VM. The disk only uses the space the guest writes. Older VMs keep what they have.

## Someone seems to be using it

The mouse moves while the sample runs, with a click about every 2 seconds and a double-click about every 3. Turn it off with `[analysis].simulate_user`. Dialogs get clicked and links get followed ([Automated interactivity](/docs/interactive-sessions/#automated-interactivity)).

The VM has an owner, dated documents, recent files, browser history and common programs ([Lived-in guests](/docs/prepare-a-vm/#lived-in-guests)). You can set a time zone and language for each run.

## It doesn't look watched

Linux samples are traced from the kernel with eBPF, so the usual debugger checks find nothing ([Syscall tracing](/docs/what-a-run-records/#syscall-tracing-ebpf)).

If a sample sleeps before it acts, give it more time with `--wait` or **Run for**.

## What a sample can still see

A determined sample can still tell. Linux guests have virtio disks and network cards made by Red Hat. The processor reports a hypervisor, and on WHPX a Windows guest shows `Microsoft Hv`. The tracer is in the process list, the account is called `analyst`, and a Windows guest has only been running for a minute or two.

## Measured

These numbers are from a Windows 11 guest under WHPX. pafish ran as a sample in a full analysis. al-khaser only writes to its own log, so it was run by hand in the same session, with the simulated user on.

| Tool | Checks | Detected before 0.9.69 | Detected now |
|---|---|---|---|
| [pafish](https://github.com/a0rtega/pafish) 0.6 | about 50 | 6 | 3 |
| [al-khaser](https://github.com/ayoubfaouzi/al-khaser) 1.1.0 (its VM, sandbox, analysis-tool and timing checks) | 286 | 30 | 16 |

What they still find, and why:

| What | pafish | al-khaser | Why it stays |
|---|---|---|---|
| The hypervisor: its name, its timing and Hyper-V's global objects | 2 | 3 | WHPX answers these itself, underneath QEMU |
| Uptime under 12 minutes | 1 | | Windows boots for every run, because WHPX can't save a running guest. On KVM a memory snapshot keeps its uptime |
| The guest agent, the virtio drivers and their PCI vendors | | 8 | YEMU needs the agent to run and watch the sample |
| QEMU's configuration device in the ACPI tables | | 2 | The firmware needs it to boot |
| No thermal zones | | 1 | QEMU can't add them without a custom table |
| Disk size and the DVD drive's name | | 2 | Fixed in Windows VMs made since 0.9.69. The one tested was older |

A `clean` verdict means nothing was seen. It doesn't mean the file is safe, since a sample that spots the VM can simply behave. See [Evasion in the threat model](/security/#residual-risks-what-the-analyst-must-manage).
