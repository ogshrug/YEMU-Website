---
title: Anti-evasion
description: How YEMU makes common sandbox checks harder to pass, and what a sample can still see.
matches: "0.9.74"
---

Some malware checks whether it's in a sandbox and does nothing if it is. YEMU makes the common checks harder to pass:

- **Hardware names** (QEMU backend, `[qemu].disguise`): the firmware, system, board, chassis, processor and memory (SMBIOS) report an ordinary office PC with a serial that stays the same for each VM, the ACPI tables don't say `BOCHS`, and Windows guests' disk isn't `QEMU HARDDISK` (nor, on VMs created from 0.9.69, their DVD drive `QEMU DVD-ROM`). On WHPX, a Windows guest's processor has your own PC's vendor and model name instead of `QEMU Virtual CPU`, and its hypervisor bit is off. VMs created from 0.9.14 on also get an Intel network card address instead of QEMU's `52:54:00:...`. Existing VMs keep theirs, because a Linux guest's network configuration is tied to it.
- **Hardware a PC has**: a disguised VM also describes a desktop's caches, port connectors, slots, voltage, temperature and current probes, fans and onboard devices, which QEMU leaves out. New Windows VMs get a 128 GB disk, since samples take one under 80 GB for a VM. It only takes the space the guest writes.
- **A user**: the mouse moves around the screen while the sample runs, with a click about every 2 seconds and a double-click about every 3, in the middle of the screen (`[analysis].simulate_user`), for samples that wait for input before doing anything. Dialogs are clicked through, with the pointer on the button, and lures followed (see [Automated interactivity](/docs/interactive-sessions/#automated-interactivity)).
- **Time**: samples that sleep before acting can be given longer, per sample (`--wait`, **Run for**).
- **No debugger**: Linux samples are traced with eBPF, so `TracerPid` is 0 and `ptrace(PTRACE_TRACEME)` works (see [Syscall tracing](/docs/what-a-run-records/#syscall-tracing-ebpf)).
- **Someone's computer**: an owner, dated documents, recent files, browser history and common software (see [Lived-in guests](/docs/prepare-a-vm/#lived-in-guests)), and a time zone and locale per run.

## What a sample can still see

A determined sample can still tell. Linux guests use virtio disks and network cards (vendor Red Hat), the CPU reports a hypervisor (Windows guests on WHPX still show its vendor, `Microsoft Hv`, and the extra time some instructions take), the tracer (bpftrace, or strace) is in the process list, the account is called `analyst`, and a Windows guest booted for each run has only been up for a minute or two.

## Measured

Measured on a Windows 11 guest under WHPX: pafish as a sample in a full analysis, al-khaser (whose results are only in its own log) the same way by hand, in the analyst's session with the simulated user moving and clicking:

| Tool | Checks | Detected before 0.9.69 | Detected now |
|---|---|---|---|
| [pafish](https://github.com/a0rtega/pafish) 0.6 | about 50 | 6 | 3 |
| [al-khaser](https://github.com/ayoubfaouzi/al-khaser) 1.1.0 (its VM, sandbox, analysis-tool and timing checks) | 286 | 30 | 16 |

What's left, and why it stays:

- **The hypervisor** (pafish 2, al-khaser 3): the hypervisor's vendor (`Microsoft Hv`, from `cpuid` 0x40000000), the time an instruction that exits to the hypervisor takes, and Hyper-V's global objects. WHPX answers these itself, below QEMU; hiding them needs a different hypervisor or a patched QEMU.
- **Uptime under 12 minutes** (pafish 1): Windows boots for each run, because WHPX can't save a running guest's memory. On KVM, a memory snapshot keeps the uptime it was saved with.
- **The guest agent and drivers YEMU needs** (al-khaser 8): `qemu-ga.exe` and its folder, the virtio serial and balloon drivers and their folder, and their PCI vendors (1AF4, 1B36). The agent is how YEMU runs and watches the sample; renaming it wouldn't hide the drivers.
- **QEMU's firmware configuration device in the ACPI tables** (al-khaser 2): QEMU always describes it (`FWCF`, `QEMU0002`), and the firmware needs it to boot.
- **Thermal zones** (al-khaser 1): those come from ACPI, which QEMU doesn't let you add to without a custom table.
- **Disk size and the install drive** (al-khaser 2 on win11-clean): fixed for Windows VMs created from 0.9.69, which have a 128 GB disk and never had a `QEMU DVD-ROM`. Older VMs keep theirs.

A `clean` verdict means nothing was observed, not that the file is safe: a sample that spots the VM can simply behave. See [Evasion in the threat model](/security/#residual-risks-what-the-analyst-must-manage).
