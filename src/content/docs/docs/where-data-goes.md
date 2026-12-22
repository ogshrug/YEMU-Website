---
title: Where data goes
description: Where YEMU keeps its database, reports, logs, settings and VMs.
matches: "0.9.76"
---

| What | Linux | Windows |
|---|---|---|
| Database, reports, captures, synced rules, logs | `~/.local/share/yemu/` | `%LOCALAPPDATA%\YEMU\` |
| Log file (rotated, 5 × 5 MB) | `~/.local/share/yemu/logs/yemu.log` | `%LOCALAPPDATA%\YEMU\logs\yemu.log` |
| Config file | `~/.config/yemu/config.toml` | `%LOCALAPPDATA%\YEMU\config.toml` |
| VM disks and base images | `/var/tmp/yemu-$USER/` (QEMU must be able to read it. YEMU refuses the folder if another user owns it) | `%LOCALAPPDATA%\YEMU\vms\` |
| `qemu` backend VMs (config, disk, console log) | `<VM storage>/qemu/<name>/` | same |
| Built-in rules (always loaded) | `yemu/rules/default.yar` inside the program | same |

`yemu paths` shows where everything is on your computer. To keep it all in one folder, set `YEMU_HOME=<dir>`. To move only the VMs, set `YEMU_VM_DIR`.
