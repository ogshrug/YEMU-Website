---
title: Prepare an analysis VM
description: Build an isolated Linux or Windows 11 analysis VM with a clean-baseline snapshot.
matches: "0.9.78"
---

Samples run in a VM that YEMU puts back to a clean snapshot before each run. YEMU can build that VM for you. If you make your own, it needs **qemu-guest-agent** running and a snapshot called **`clean-baseline`**.

## Create one automatically (recommended)

```bash
yemu vm create ubuntu-clean               # --distro fedora, --no-desktop, --ram 4096, --cpus 4, --disk 40
yemu vm create win11-clean --distro windows
yemu vm create win11-office --distro windows --presets browser,pdf,archive,office
yemu vm furnish ubuntu-clean              # presets and a lived-in look for a VM built before 0.9.54
yemu vm catalog                           # the base distros
```

You can pick from these. Windows has [its own page](/docs/windows-guests/).

| `--distro` | Distro | Family | Installs samples of type |
|---|---|---|---|
| `ubuntu` (default) | Ubuntu 26.04 LTS | Debian | `.deb` |
| `fedora` | Fedora 44 | Red Hat | (ELF and scripts) |
| `arch` | Arch Linux | Arch | (ELF and scripts) |
| `opensuse` | openSUSE Tumbleweed | SUSE | (ELF and scripts) |
| `windows` | Windows 11 Enterprise 26H2 (90-day evaluation) | Windows | `.exe`, `.dll`, `.msi`, Office files, scripts, shortcuts, emails |

They all come with an XFCE desktop that signs in as `analyst`, so programs with windows can open them. `--no-desktop` leaves it out, and the VM builds and boots faster.

Memory, CPUs and disk start at the recommended size: 3 GB, 2 CPUs and 20 GB for Linux, and 6 GB, 4 CPUs and 128 GB for Windows. In the app, pick another size from the list, or **Custom** to type your own. The disk only takes up the space the VM really uses.

In the app, **Create VM** does the same as `yemu vm create`:

1. Downloads the distro's cloud image. The next VM reuses it.
2. Creates the `analyst` account, which samples run as. It has no `sudo`, and you can't log in to it over SSH with a password.
3. Boots the VM with internet access to install `qemu-guest-agent`, `strace`, `bpftrace`, `tcpdump`, `yara` and the desktop. If a step fails, YEMU stops and tells you which. The guest's own log is `/var/log/yemu-provision.log`.
4. Installs the software presets and makes the VM [look used](/docs/prepare-a-vm/#lived-in-guests).
5. Moves the VM to the isolated network and checks that it can't reach the internet any more. That's `malware-analysis` on libvirt and `restrict=on` on QEMU.
6. Takes the `clean-baseline` snapshot and prints the `analyst` password. Interactive sessions set a new password each time.

### Lived-in guests

Malware often looks for signs that a person uses the computer. An empty Documents folder, no browser history or a PC called `ubuntu-clean` can be enough to give a VM away. So YEMU makes each new VM look used before it takes the snapshot.

It gets a made-up owner and company, which stay the same for the same VM name. Linux guests get a hostname like `maria-thinkpad`, and Windows guests one like `DESKTOP-XXXXXXX`. Documents, Downloads and the desktop fill up with spreadsheets, letters, invoices and a boarding pass, dated over the last few months and listed in recent files.

The guest's browser also visits a few popular sites while the VM still has internet. Those visits come from your address, like the downloads do. YEMU picks sites that don't redirect to a page for your country, so the history doesn't show where you are.

Common programs are installed as presets. Choose them with `--presets`, `[vm].presets` or the **Software** row in Create VM:

| Preset | Installs | On by default |
|---|---|---|
| `browser` | Firefox | Yes |
| `pdf` | SumatraPDF on Windows, Atril on Linux | Yes |
| `archive` | 7-Zip | Yes |
| `office` | LibreOffice, which also opens Word and Excel files. Microsoft Office needs your own licence | No |

Linux guests get them from their distro's signed packages. Windows guests get the publishers' installers, and each one has to match a known SHA-256. `--presets none` installs nothing.

If you don't want the owner, documents and history, use `--plain` or untick **Make it look used**. To give a VM you already have the full treatment, run `yemu vm furnish <name>`. It goes online for that, then back to the isolated network, where YEMU checks it and takes the snapshot again.

Some samples only act in certain countries. You can set the time zone and language for one run with `yemu analyze --timezone Europe/Berlin --locale de-DE`, or for every run with `[analysis].guest_timezone` and `guest_locale`. On Windows this also adds the keyboard language. On Linux it sets the sample's `LANG`.

## Build one by hand (libvirt)

1. Create a VM in `virt-manager`, for example `ubuntu-clean`.
2. Inside the guest, install and enable the agent and the monitoring tools:
   ```bash
   sudo apt install -y qemu-guest-agent strace bpftrace tcpdump yara
   sudo systemctl enable --now qemu-guest-agent
   ```
3. Make sure the domain XML has the agent channel:
   ```xml
   <channel type='unix'>
     <target type='virtio' name='org.qemu.guest_agent.0'/>
   </channel>
   ```
4. Attach the VM to the `malware-analysis` network, then take the snapshot:
   ```bash
   virsh snapshot-create-as ubuntu-clean clean-baseline "Clean state for analysis"
   ```
