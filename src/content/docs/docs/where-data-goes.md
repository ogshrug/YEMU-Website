---
title: Where data goes
description: Where YEMU keeps its database, reports, logs, settings and VMs.
matches: "0.9.61"
---

| What | Linux | Windows |
|---|---|---|
| Database, reports, captures, synced rules, logs | `~/.local/share/yemu/` | `%LOCALAPPDATA%\YEMU\` |
| Log file (rotated, 5 × 5 MB) | `~/.local/share/yemu/logs/yemu.log` | `%LOCALAPPDATA%\YEMU\logs\yemu.log` |
| Config file | `~/.config/yemu/config.toml` | `%LOCALAPPDATA%\YEMU\config.toml` |
| VM disks and base images | `/var/tmp/yemu-$USER/` (must be readable by QEMU; YEMU refuses it if another user owns it, and keeps it at mode 711) | `%LOCALAPPDATA%\YEMU\vms\` |
| `qemu` backend VMs (config, disk, console log) | `<VM storage>/qemu/<name>/` | same |
| Built-in rules (always loaded) | `yemu/rules/default.yar` inside the program | same |

`yemu paths` prints the real locations on your machine. Set `YEMU_HOME=<dir>` to keep everything in one folder (portable installs, tests). Set `YEMU_VM_DIR` to move VM storage.
