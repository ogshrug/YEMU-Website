---
title: Anti-evasion
description: How YEMU makes common sandbox checks harder to pass, and what a sample can still see.
matches: "0.9.62"
---

Some malware checks whether it's in a sandbox and does nothing if it is. YEMU makes the common checks harder to pass:

- **Hardware names** (QEMU backend, `[qemu].disguise`): the firmware, system, board and chassis (SMBIOS) report an ordinary office PC with a serial that stays the same for each VM, the ACPI tables don't say `BOCHS`, and Windows guests' disk isn't `QEMU HARDDISK`. On WHPX, a Windows guest's processor has your own PC's vendor and model name instead of `QEMU Virtual CPU`, and its hypervisor bit is off. VMs created from 0.9.14 on also get an Intel network card address instead of QEMU's `52:54:00:...`. Existing VMs keep theirs, because a Linux guest's network configuration is tied to it.
- **A user**: the mouse moves around the screen while the sample runs, with a click or double-click now and then in the middle of the screen (`[analysis].simulate_user`), for samples that wait for input before doing anything, and dialogs are clicked through and lures followed (see [Automated interactivity](/docs/interactive-sessions/#automated-interactivity)).
- **Time**: samples that sleep before acting can be given longer, per sample (`--wait`, **Run for**).
- **No debugger**: Linux samples are traced with eBPF, so `TracerPid` is 0 and `ptrace(PTRACE_TRACEME)` works (see [Syscall tracing](/docs/what-a-run-records/#syscall-tracing-ebpf)).
- **Someone's computer**: an owner, dated documents, recent files, browser history and common software (see [Lived-in guests](/docs/prepare-a-vm/#lived-in-guests)), and a time zone and locale per run.

## What a sample can still see

A determined sample can still tell. Linux guests use virtio disks and network cards (vendor Red Hat), the CPU reports a hypervisor (Windows guests on WHPX still show its vendor, `Microsoft Hv`, and the extra time some instructions take), the tracer (bpftrace, or strace) is in the process list, the account is called `analyst`, and a Windows guest booted for each run has only been up for a minute or two.

## Measured

Measured with [pafish](https://github.com/a0rtega/pafish) 0.6 on WHPX: 9 checks detected a Windows 11 guest before these changes and lived-in guests, 5 do now. The 5 are instruction timing, the hypervisor's vendor, uptime under 12 minutes, and two for a message box only a person would answer.

A `clean` verdict means nothing was observed, not that the file is safe: a sample that spots the VM can simply behave. See [Evasion in the threat model](/security/#residual-risks-what-the-analyst-must-manage).
