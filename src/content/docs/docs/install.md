---
title: Install YEMU
description: Requirements, release packages and source installs of YEMU on Windows, Linux and WSL2.
matches: "0.9.61"
---

You need a CPU with VT-x or AMD-V enabled in firmware, and QEMU (or libvirt on Linux) to run real VMs. `yemu doctor` checks everything.

## Platform support

| Host | CLI (`yemu`) | Real VM analysis | Desktop app |
|---|---|---|---|
| Linux (Ubuntu 22.04+ / Debian 12+) | Yes | Yes: `libvirt` backend (KVM) or `qemu` backend | Yes |
| Windows 10/11 | Yes | Yes: `qemu` backend with WHPX acceleration | Yes |
| Windows through WSL2 | Yes | Yes (needs nested virtualization for KVM speed) | Yes, through WSLg |

YEMU has three VM backends. `[vm].backend = "auto"` (the default) picks the first one that works:

| Backend | Hosts | How it works |
|---|---|---|
| `libvirt` | Linux | libvirt/QEMU-KVM domains, the guest agent through libvirt, isolated libvirt networks, and live memory snapshots. Needs libvirt installed (`scripts/setup_linux.sh` sets it up); the Linux bundle and source installs both support it |
| `qemu` | Windows, Linux | Runs `qemu-system-x86_64` directly and talks to the guest agent over a local socket. Uses WHPX, KVM or TCG acceleration. Uses QEMU user-mode networking (`restrict=on` for analysis). Snapshots are qcow2 snapshots; on KVM they keep the running guest's memory too, so a run starts it in seconds instead of booting it (`[qemu].memory_snapshots`). WHPX can't save a running guest, so on Windows hosts every run boots |
| `mock` | any | Canned responses, so you can explore the UI and CLI without a hypervisor |

Guests can be Linux (traced with eBPF, or strace where the guest has no bpftrace) or Windows 11 (traced with Process Monitor). See [Prepare an analysis VM](/docs/prepare-a-vm/).

## From a release (no Python needed)

Download the latest version from the [download page](/download/) or from [GitHub Releases](https://github.com/ogshrug/YEMU/releases):

| Package | Contents |
|---|---|
| `YEMU-<version>-windows-x64-setup.exe` | Windows installer: Start-menu and desktop shortcuts, and an optional `yemu` entry on PATH. It installs per user by default, so it doesn't need admin. It shows what YEMU downloads ([Privacy](/security/#privacy)) and lets you turn each download off. |
| `YEMU-<version>-windows-x64.zip` | Portable Windows build. Unzip it, then run `yemu-gui.exe` or `yemu.exe`. |
| `YEMU-<version>-linux-x86_64.tar.gz` | Linux bundle. Unpack it, then run `./install.sh` (for your user) or `sudo ./install.sh --system`; `--uninstall` removes it again (your data and settings stay). It supports both the `qemu` and `libvirt` backends; for libvirt it uses the system's libvirt, so install that first (`scripts/setup_linux.sh`). |
| `yemu-<version>-py3-none-any.whl` | For `pip install` into your own environment. Add `[gui]` for the desktop app. YEMU isn't on PyPI, so install from the wheel (see below). |

### With pip

You need Python 3.10 or newer. Download the wheel, then install it by its file name:

```bash
python -m venv .venv                                      # then activate it
pip install "./yemu-<version>-py3-none-any.whl[gui]"      # without [gui] for the command line only
```

The [download page](/download/) has the full command for the latest release.

### Check the download

Each release lists `SHA256SUMS.txt`. The Windows files aren't code-signed yet, so SmartScreen may warn on first run; see [Code signing](https://github.com/ogshrug/YEMU/blob/main/docs/code-signing.md).

### Install QEMU

YEMU doesn't bundle QEMU. On Windows, install it with winget and turn on **Windows Hypervisor Platform** for hardware acceleration:

```powershell
winget install SoftwareFreedomConservancy.QEMU
# Admin PowerShell, then reboot:
Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -All
```

On Debian and Ubuntu:

```bash
sudo apt install qemu-system-x86 qemu-utils
```

For the `libvirt` backend, use `scripts/setup_linux.sh` from the source (below). Then run `yemu doctor`, and create a VM: `yemu vm create ubuntu-clean` for Linux samples, `yemu vm create win11-clean --distro windows` for Windows ones (see [Windows 11 guests](/docs/windows-guests/)).

## Windows (from source)

Get the source first, with `git clone https://github.com/ogshrug/YEMU`, and run these in its folder:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup_windows.ps1 -CreateVM ubuntu-clean
powershell -ExecutionPolicy Bypass -File scripts\setup_windows.ps1 -CreateVM win11-clean -Distro windows
```

The script:

1. Installs QEMU with winget if it's missing.
2. Checks **Windows Hypervisor Platform** (run it as admin to have the feature enabled for you).
3. Creates `.venv`, installs YEMU into it and runs `yemu doctor`.
4. With `-CreateVM`, it also builds the analysis VM (`-Distro windows` for a Windows 11 guest; Ubuntu by default).

To do the same by hand:

```powershell
winget install SoftwareFreedomConservancy.QEMU
# Admin PowerShell, then reboot:
Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -All
py -m venv .venv
.venv\Scripts\activate
pip install -e ".[gui,dev]"
yemu doctor
yemu vm create ubuntu-clean                     # Linux samples
yemu vm create win11-clean --distro windows     # Windows samples: newest Windows 11, about an hour
yemu gui
```

## Linux, including WSL2 (from source)

In the folder of a `git clone https://github.com/ogshrug/YEMU`:

```bash
bash scripts/setup_linux.sh               # libvirt + desktop app + CLI
bash scripts/setup_linux.sh --qemu-only   # lighter: standalone QEMU backend + CLI
```

The script installs the apt packages, including the Qt runtime libraries, and adds you to the `libvirt` and `kvm` groups (log out and back in afterwards). It then creates `.venv` with system site-packages, which gives it the distro's libvirt bindings, and runs `pip install -e ".[linux,gui,dev]"`.

Inside **WSL2**, the script also:

- Turns on systemd in `/etc/wsl.conf`, because libvirtd needs it.
- Tells you if `/dev/kvm` is missing. To fix that, add the following to `%UserProfile%\.wslconfig` and run `wsl --shutdown`:
  ```ini
  [wsl2]
  nestedVirtualization=true
  ```
- Inside WSL2, WSLg shows the Linux build of the desktop app. On Windows you can also just run the native app.
