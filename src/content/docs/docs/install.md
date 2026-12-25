---
title: Install YEMU
description: Requirements, release packages and source installs of YEMU on Windows, Linux and WSL2.
matches: "0.9.77"
---

To run real VMs you need QEMU (or libvirt on Linux) and a processor with VT-x or AMD-V turned on in the BIOS. Once YEMU is installed, `yemu doctor` tells you if anything's missing.

## Platform support

| Host | CLI (`yemu`) | Real VM analysis | Desktop app |
|---|---|---|---|
| Linux (Ubuntu 22.04+ / Debian 12+) | Yes | Yes: `libvirt` backend (KVM) or `qemu` backend | Yes |
| Windows 10/11 | Yes | Yes: `qemu` backend with WHPX acceleration | Yes |
| Windows through WSL2 | Yes | Yes (needs nested virtualization for KVM speed) | Yes, through WSLg |

YEMU can run VMs in three ways, called backends. By default it uses the first one that works, and `[vm].backend` lets you choose:

| Backend | Hosts | How it works |
|---|---|---|
| `libvirt` | Linux | Uses libvirt with KVM, isolated networks and live memory snapshots. You need libvirt installed, which `scripts/setup_linux.sh` does for you |
| `qemu` | Windows, Linux | Runs QEMU directly, with WHPX, KVM or TCG. On KVM a snapshot also keeps the running guest's memory, so a run starts in seconds. WHPX can't do that, so on Windows the VM boots for every run |
| `mock` | any | Made-up results, so you can look around without a VM |

The VM itself can be Linux or Windows 11. See [Prepare an analysis VM](/docs/prepare-a-vm/).

## From a release (no Python needed)

Download the latest version from the [download page](/download/) or from [GitHub Releases](https://github.com/ogshrug/YEMU/releases):

| Package | Contents |
|---|---|
| `YEMU-<version>-windows-x64-setup.exe` | Windows installer. It adds shortcuts, can put `yemu` on your PATH, and doesn't need admin. It also shows [what YEMU downloads](/security/#privacy) and lets you turn each one off. |
| `YEMU-<version>-windows-x64.zip` | Portable Windows build. Unzip it, then run `yemu-gui.exe` or `yemu.exe`. |
| `YEMU-<version>-linux-x86_64.tar.gz` | Linux bundle. Unpack it and run `./install.sh` for yourself, or `sudo ./install.sh --system` for everyone. `--uninstall` removes it and keeps your data. To use libvirt, install that first. |
| `yemu-<version>-py3-none-any.whl` | For pip. Add `[gui]` for the desktop app. YEMU isn't on PyPI, so you install this file (see below). |

### With pip

You need Python 3.10 or newer. Download the wheel, then install it by its file name:

```bash
python -m venv .venv                                      # then activate it
pip install "./yemu-<version>-py3-none-any.whl[gui]"      # without [gui] for the command line only
```

The [download page](/download/) has the full command for the latest release.

### Check the download

Every release has a `SHA256SUMS.txt` to compare your download with. The Windows files aren't code-signed yet, so SmartScreen may warn you the first time. See [Code signing](https://github.com/ogshrug/YEMU/blob/main/docs/code-signing.md).

### Install QEMU

QEMU doesn't come with YEMU. On Windows, install it with winget and turn on **Windows Hypervisor Platform**, or the VM will be slow:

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

The script installs the packages YEMU needs, adds you to the `libvirt` and `kvm` groups, and installs YEMU in `.venv`. Log out and back in afterwards, so the groups take effect.

Inside **WSL2**, the script also:

- Turns on systemd in `/etc/wsl.conf`, because libvirtd needs it.
- Tells you if `/dev/kvm` is missing. To fix that, add the following to `%UserProfile%\.wslconfig` and run `wsl --shutdown`:
  ```ini
  [wsl2]
  nestedVirtualization=true
  ```

WSLg shows the desktop app in a window. You can also run the Windows version instead.
