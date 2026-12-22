---
title: Prepare an analysis VM
description: Build an isolated Linux or Windows 11 analysis VM with a clean-baseline snapshot.
matches: "0.9.74"
---

The pipeline needs a VM that has **qemu-guest-agent** running and a snapshot named **`clean-baseline`**.

## Create one automatically (recommended)

```bash
yemu vm create ubuntu-clean               # --distro fedora, --no-desktop, --ram 4096, --cpus 4, --disk 40
yemu vm create win11-clean --distro windows
yemu vm create win11-office --distro windows --presets browser,pdf,archive,office
yemu vm furnish ubuntu-clean              # presets and a lived-in look for a VM built before 0.9.54
yemu vm catalog                           # the base distros
```

YEMU builds one VM per Linux family, from the most popular distro in each, and Windows 11 (see [Windows 11 guests](/docs/windows-guests/)). Ubuntu stays the default:

| `--distro` | Distro | Family | Installs samples of type |
|---|---|---|---|
| `ubuntu` (default) | Ubuntu 26.04 LTS | Debian | `.deb` |
| `fedora` | Fedora 44 | Red Hat | (ELF and scripts) |
| `arch` | Arch Linux | Arch | (ELF and scripts) |
| `opensuse` | openSUSE Tumbleweed | SUSE | (ELF and scripts) |
| `windows` | Windows 11 Enterprise 26H2 (90-day evaluation) | Windows | `.exe`, `.dll`, `.msi`, Office files, scripts, shortcuts, emails |

Every one gets an XFCE desktop that logs in by itself as `analyst`, so interactive sessions show a real desktop and a package's programs start in that session during an analysis. `--no-desktop` leaves it out, which makes the VM faster to build and boot.

The desktop app's **Create VM** button runs the same flow:

1. Downloads the distro's cloud image. It's cached, so the next VM reuses it.
2. Builds a cloud-init seed. It creates the `analyst` account with no `sudo` (samples run as it; its random password is set later through the guest agent, so the seed holds none), turns off SSH password login, and installs `qemu-guest-agent`, `strace`, `bpftrace`, `tcpdump`, `yara` and the desktop. The guest logs the install to `/var/log/yemu-provision.log`, and YEMU stops with the failing step if one fails.
3. Boots the VM on a **NAT** network so the guest can install its tools (`yemu-provision` on libvirt, user-mode NAT on qemu).
4. Moves the VM onto the **isolated** analysis network: `malware-analysis` with no `<forward>` on libvirt, or `restrict=on` on qemu. Then it checks that the VM can no longer reach the internet.
5. Installs the [software presets](/docs/prepare-a-vm/#lived-in-guests) and makes the guest look used, still on the NAT network.
6. Waits for the desktop to start, takes the `clean-baseline` snapshot, removes the first-boot disc and prints the `analyst` password. Interactive sessions set a fresh password each time.

### Lived-in guests

Malware often checks whether a person uses the machine before it does anything: an empty Documents folder, no recent files, no browser history, a computer called `ubuntu-clean` or an account named after a sandbox all give a fresh VM away. So every new VM is furnished before its snapshot is taken:

- **An owner**: a made-up person and company, the same for the same VM name. Windows records them as the account's full name and the registered owner and organization, and the PC is renamed `DESKTOP-XXXXXXX` (Setup names it after the account, `ANALYST-...`); Linux guests get them as the account's full name and a hostname like `maria-thinkpad` instead of the VM's name.
- **Documents with a history**: spreadsheets, letters, meeting notes, invoices and a boarding pass in Documents, Downloads and the desktop, dated over the last months, and in the recent-files list (Windows' Recent folder, Linux's `recently-used.xbel`).
- **Browser history**: the guest's browser visits a handful of popular sites while the VM still has internet (Edge on Windows, Firefox on Linux). Like the provisioning downloads, those visits come from your computer's address. YEMU picks sites that don't redirect to a page for your location, so the history doesn't reveal where you are.
- **Software presets** (`--presets`, `[vm].presets`, or the **Software** row in Create VM): `browser` (Firefox), `pdf` (SumatraPDF on Windows, Atril on Linux), `archive` (7-Zip) and `office` (LibreOffice, which also opens Word and Excel files, so document lures open; Microsoft Office needs your own licence). The first three are the default. Linux guests get them from their distro's signed packages. Windows guests get the publishers' installers, each pinned by SHA-256 (checked weekly, like the other guest tools). `--presets none` installs none.

`--plain` (or unticking **Make it look used**) skips the owner, documents and history. `yemu vm furnish <name>` does all of this for a VM you already have: it starts the VM from its snapshot on the NAT network, furnishes it, moves it back onto the isolated network, checks it's isolated and takes the snapshot again.

Each run can also give the guest a time zone and locale (`yemu analyze --timezone Europe/Berlin --locale de-DE`, or `[analysis].guest_timezone` and `guest_locale`), for samples that only act in some countries. On Windows, the locale sets the analyst's formats and adds that keyboard language. On Linux, it sets the sample's `LANG`.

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
