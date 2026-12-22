---
title: What a run records
description: Tracing, disk changes, capabilities, memory, network signatures, Sigma, configurations, screenshots and HTTPS.
matches: "0.9.74"
---

This page covers each source of evidence in a run: how it is collected, where it shows up in the report, and the setting that turns it off. How each finding counts towards the verdict is on the [Scoring](/docs/scoring/) page.

## Syscall tracing (eBPF)

Linux samples are traced with an eBPF program ([bpftrace](https://github.com/bpftrace/bpftrace)) rather than strace. strace uses ptrace, which a sample can see (`TracerPid` in `/proc/self/status`, or a `ptrace(PTRACE_TRACEME)` that fails), and some malware stops when it does. The eBPF program watches from the kernel, so neither check shows anything.

- It records the syscalls YEMU reads from strace: programs started, files written, renamed, linked, deleted and chmod-ed, connections and DNS queries, for the sample and every process it starts. The report is the same either way.
- It needs bpftrace 0.20 or newer, an x86-64 guest whose kernel has BTF (`/sys/kernel/btf/vmlinux`), and `setpriv`. VMs made with `yemu vm create` from 0.9.19 on have bpftrace. Older VMs keep using strace until they're rebuilt, or until bpftrace is installed in the guest and the snapshot is retaken.
- `[analysis].tracer`: `auto` (default) uses eBPF where the guest can run it and strace elsewhere, `ebpf` does the same but warns when it falls back, and `strace` always uses strace.
- Strings (file names, arguments) are cut at 200 bytes; strace keeps 256. If the sample makes syscalls faster than the tracer can hand them over, some are lost, and the run says how many.
- **Live**: while the sample runs, YEMU reads what the trace gained about once a second and shows each new process in the progress log as it starts. The live view is a preview. The full trace is parsed again at the end, and that's what the report and the score use. strace guests show their processes at the end only.

## Disk changes

Before the sample runs, YEMU lists the guest's files (path, size, times and inode). It lists them again after the run and compares the two inside the guest. This finds files that were created, modified or deleted, including ones written by processes the trace doesn't follow (services, scheduled tasks, BITS). On Linux it covers `/` plus `/tmp`, `/dev/shm`, `/var/tmp` and `/run/user`. On Windows it covers the user profiles, `ProgramData`, `Program Files`, `Windows\Temp` and the scheduled-task folders.

New or modified programs and scripts are **dropped files**: ELF, PE (`MZ`) or `#!` files on Linux, and executables, DLLs and scripts by extension on Windows. Each one is hashed and copied back to `<data>/captures/<id>-dropped/<sha256>` (up to 20 per run, 16 MB each; bigger ones are listed and hashed, not copied). It's YARA-scanned in the locked-down parser process, and its hash is checked against the [threat intelligence](/docs/threat-intelligence/) lists. YARA matches and listed hashes in dropped files score like the sample's own. A dropped file on an abuse.ch list counts as known malware even if the sample is signed. The file list itself is shown in the report but isn't scored, because it includes the guest OS's own changes. Set `[analysis].disk_diff = false` to turn it off.

## Screenshots

While the sample runs, YEMU takes a screenshot of the guest's screen every `[analysis].screenshot_interval` seconds (5 by default), and one more when the sample exits. The report's **Screenshots** tab shows them as a filmstrip, with the time after the sample started under each frame. Ransom notes, fake error messages and installer windows show up there even when the logs say little.

- The hypervisor draws each frame on the host from the guest's display (QEMU's `screendump`, or libvirt's screenshot), so the guest controls the pixels but not the file.
- A frame identical to the one before it isn't kept. At most `max_screenshots` (30) are taken per run, plus the last one. They're saved as PNGs in `<data>/captures/<id>-screens/`.
- The HTML export embeds up to 12 of them, spread over the run.
- Interactive sessions take them too. Set `screenshot_interval = 0` to turn them off.

![The Screenshots tab of a report: a harmless test script's window on the Ubuntu guest, in four frames](../../../assets/yemu/screenshots.png)

## HTTPS decryption

With `[fakenet].tls = "decrypt"` (the default), the fake internet doesn't stop at the server name: it finishes the TLS handshake as the server the sample asked for and logs the request inside, the method, host, path, user agent and the start of the body, just as for plain HTTP. The report lists these as `HTTPS GET c2.example/gate.php`, URL indicators get `https://`, and the threat-intelligence lists are checked against the full URLs.

- Every run gets its own certificate authority, made on the host. The guest trusts it for that run only: in the system store (Debian/Ubuntu, Fedora, Arch and openSUSE each keep it elsewhere), Firefox's enterprise policy, and on Windows the machine's Root store. The snapshot revert removes it, and nothing of it is kept on the host. Checked on Ubuntu (curl, wget, Python) and Windows 11 (PowerShell's `Invoke-WebRequest`, including a POST body).
- The fake internet signs a certificate for each name the sample asks for, with the address as the name when it sends none.
- Programs that use the system's certificates accept it: curl, wget, Python's `urllib` and `ssl`, Edge and Chrome on Windows, PowerShell and .NET. Programs with a CA list of their own (Python `requests` and `certifi`, Node, Java) or a pinned certificate refuse it. The report then shows `certificate refused` with the reason, which says something about the sample too.
- `close` or `hold` (on the **Fake internet** page under TLS) only log the server name, as before.

## Capabilities (capa)

For PE and ELF samples, YEMU runs Mandiant's [capa](https://github.com/mandiant/capa) on the file. capa disassembles the code and lists what it can do ("acquire debug privileges", "encode data using XOR", "inject shellcode"), each mapped to [MITRE ATT&CK](https://attack.mitre.org) techniques and [MBC](https://github.com/MBCProject/mbc-markdown) behaviours. The report's **Capabilities** tab lists the techniques first, then every capability by area. The HTML and PDF reports have a "Capabilities (capa)" section, the STIX export adds an `attack-pattern` per technique, and the MISP export tags the event with the MITRE ATT&CK galaxy.

- capa runs while the VM does, in the locked-down parser process like every other parser of the sample. It reads the file first, then vivisect loads it from memory, so the worker still opens no file after locking down.
- It shows what the code *can* do, not what it did, and ordinary programs have many of the same capabilities. So it isn't scored: the verdict still comes from the behaviour, YARA, static signals and threat intelligence.
- The rules come from [capa-rules](https://github.com/mandiant/capa-rules) at the tag of the installed capa (they're released together). They're downloaded the first time they're needed (with `[rules].auto_update`) or with `yemu sync-rules`. `yemu doctor` shows whether they're ready.
- Big programs take minutes to disassemble: `[analysis].capa_timeout` (default 600 s) stops it, and files over 64 MB are skipped. Set `[analysis].capa = false` to turn it off.

## Memory forensics (Volatility)

At the end of the run, before anything else runs in the guest, YEMU writes the guest's RAM to a file on the host and reads it with [Volatility 3](https://github.com/volatilityfoundation/volatility3). Tools inside the guest can be lied to by malware; the memory itself can't hide that easily. The report's **Memory** tab, and the HTML and PDF reports, list:

- **Injected code**: memory that is executable and writable, or executable with no file behind it (Volatility's `malfind`), with its address, protection and first bytes, and whether it holds a whole PE or ELF file. It's scored (+35) only in the sample's own processes, and only where it can't be a JIT compiler's work: on Windows, where .NET, script engines, Defender and the search host all keep such memory, only a region holding a whole PE file counts; on Linux any region does, except in JIT runtimes (node, java, dotnet, pwsh, mono). The rest is shown but not scored.
- **Hidden processes**: running in memory (found by scanning for process structures) but missing from the kernel's process list, which is how rootkits hide them (+60).
- **Hooked system calls** (Linux): entries of the system call table that point outside the kernel (+60).
- The **network sockets** and **processes** in memory, the sample's marked.

How it runs:

- Volatility 3 comes with YEMU: the installer and the Windows and Linux bundles include it, and installing the release wheel with pip installs it too. `[memory].volatility` can point at another `vol` program instead. Volatility has its own license (the [Volatility Software License](https://www.volatilityfoundation.org/license/vsl-v1.0)); see NOTICE. `yemu doctor` shows which one is used.
- The dump is as big as the guest's RAM (3 GB for the catalog's Ubuntu VM: about 10 s to write). It goes to `<data>/captures/<id>-memory/` and is deleted once read, unless `[memory].keep_dump = true`. YEMU checks there's room first.
- Dumps you keep, any an interrupted run left, and the [process dumps](/docs/what-a-run-records/#process-dumps) (up to 64 MB a run) are deleted automatically once they're older than `[memory].cleanup_days` (7 by default; the report keeps the process dumps' hashes and YARA results), when the app starts and before each analysis. In **Settings → Memory dumps**, one button switches that between automatic and manual (`[memory].cleanup = "auto"` or `"manual"`); the card also shows how much space dumps take and has **Delete all dumps now**. From the command line: `yemu cleanup` (older than `cleanup_days`), `yemu cleanup --older-than 3` or `yemu cleanup --all`. A dump written in the last 10 minutes is never touched, since a run may be using it.
- Volatility runs on the host while the run collects its logs, one check at a time in a separate process with the parser worker's limits (memory, CPU, Low integrity on Windows; on Linux no network). The whole set takes about 2 minutes for a 3 GB Linux dump and 3 to 4 for the Windows 11 VM's 6 GB; `[memory].timeout` (default 900 s) caps it.
- Linux needs the guest kernel's symbols. YEMU looks up the guest's `/proc/version` in the [Abyss-W4tcher/volatility3-symbols](https://github.com/Abyss-W4tcher/volatility3-symbols) index (Ubuntu, Debian, Kali, AlmaLinux, Rocky) and downloads the matching file from GitHub once per kernel, into `<cache>/volatility/linux/`. For another kernel, make the symbol file with [dwarf2json](https://github.com/volatilityfoundation/dwarf2json) and put it there. Windows symbols come from Microsoft's symbol server, which Volatility asks itself; they're kept in `<cache>/volatility/windows/`.
- Works on the qemu backend (QEMU's `dump-guest-memory`) and libvirt (a memory-only core dump; the file must be readable by your user, which depends on libvirt's settings). Turn it off with `[memory].enabled = false`.

## Process dumps

On Linux guests, at the end of the run, YEMU also copies the suspicious parts of the sample's own memory out of the guest, without a full memory image or kernel symbols:

- For each of the sample's processes still running, it lists the regions that are executable and either writable or backed by no file (from `/proc/<pid>/maps`, leaving out the kernel's own pages such as `[vdso]`). That's where injected or unpacked code lives.
- Each region is copied with `dd` from `/proc/<pid>/mem`, at most 32 regions, 16 MB each and 64 MB in all, pulled to the host and saved by content under `<data>/captures/<id>-dumps/<sha256>.bin`. YARA scans them in the locked-down parser worker; matches join the run's memory matches.
- The **Memory** tab and the HTML and PDF reports list each region with its process, address, protection, size, first bytes, what it holds (an ELF or PE file) and its YARA matches. A region with code in it counts as injected code (`memory_injection`, +35, once with Volatility's), except in JIT runtimes (node, java, dotnet...) unless it holds a whole executable.
- `[memory].process_dumps = false` turns it off. Windows guests get the same view from Volatility instead.

## Malware configurations

Some families keep their settings (C2 addresses, keys, campaign ID) encoded inside the program. YEMU decodes them for ten families, from their published formats:

| Family | What's read |
|---|---|
| Cobalt Strike | The beacon's settings block (XORed with 0x69 or 0x2e): C2 hosts and URIs, port, protocol, sleep, user agent, public key, watermark (as the campaign) |
| Metasploit | Reverse-shell stagers for Linux x86 and x64 and Windows x86: the address and port they connect back to |
| Mirai and its forks | The string table, XORed with one byte (found from its encoded `/dev/watchdog`): the C2 and report domains |
| XorDDoS | The C2 list, XORed with its 16-character key |
| AsyncRAT and DcRat | The AES-encrypted settings: hosts, ports, version, mutex, and the key (only settings whose HMAC checks out count) |
| njRAT | The plain settings beside its field separator (`\|'\|'\|`): host, port, registry key (also its mutex), campaign name and version |
| XWorm | The AES-encrypted settings, with the key made from the MD5 of its mutex: hosts, port, key, splitter, version, install name, and a Telegram bot token when there is one |
| Quasar (1.4 and later) | The AES-encrypted settings, keyed by its plain encryption key (as AsyncRAT, which took the code from Quasar): `host:port` list, version, mutex, install name, startup key and tag |
| Remcos | The `SETTINGS` resource, RC4-encrypted with the key in front and LZNT1-compressed in newer builds: C2 list (with TLS), botnet name, mutex, install name, version |
| Snake Keylogger | The DES-encrypted exfiltration settings: SMTP server, port, account, password and recipient, FTP address, Telegram bot token and chat ID |

The sample, every file it dropped and its [process dumps](/docs/what-a-run-records/#process-dumps) are checked. A YARA rule picks the extractor, but a match alone names nothing: only a configuration that decodes counts. The report's **Config** tab, and the HTML and PDF reports, show it; its C2 addresses join the network IOCs (and the threat-intelligence lookups), and it adds `malware_config` (+70). Extractors run in the locked-down parser worker. On 1,089 benign files (Windows and .NET Framework binaries, Git, and the [detection benchmark](/docs/scoring/#detection-benchmark)'s 55 installers and tools) none decoded. Of the benchmark's 24 real samples of the six .NET and Remcos families, 14 decoded; the other ten were droppers, crypters or obfuscated builds, whose settings only appear in memory once they run. Each extractor is a module in `yemu/core/configs/` with a `RULE` and `extract(data)`; output uses [MaCo](https://github.com/CybercentreCanada/Maco)'s field names.

## Network signatures (Suricata)

When [Suricata](https://suricata.io) is installed, YEMU runs it over each run's capture, with the [ET Open](https://rules.emergingthreats.net) rules, and the report's **Alerts** tab (and the HTML and PDF reports) list what fired: signature, category, severity, and where from and to. An alert of severity 1 adds +15 to the score, once (`[scoring].suricata_alert`). ET Open's `INFO`, `POLICY` and `HUNTING` rules don't count, because they fire on ordinary traffic such as the guest's own update checks.

- Suricata isn't bundled: it's GPLv2 native code with its own packages. Install it (`sudo apt install suricata` on Ubuntu, or the Windows installer from suricata.io, which needs [Npcap](https://npcap.com)), then fetch the rules with `yemu update suricata`, which runs `suricata-update` (`pip install suricata-update` if it's missing) into `<data>/suricata/rules`. `yemu doctor` shows what was found. `[suricata].path` and `[suricata].rules` point at others; `[suricata].enabled = false` turns it off.
- ET Open has no versioned releases. `suricata-update` checks each download against the checksum the source publishes, and YEMU records the SHA-256 and rule count of what it installed.
- It runs on the host after the run, one pass at a time, with the parser worker's limits (no network, capped memory and CPU, Low integrity on Windows). Its `eve.json` is read in the locked-down worker.
- HTTPS is encrypted in the capture, so signatures can't see inside it. With [HTTPS decryption](/docs/what-a-run-records/#https-decryption), the fake internet logs what it decrypted, and YEMU writes those requests to a plaintext capture of their own and runs a second pass. Its alerts are listed apart, as **decrypted HTTPS**.
- Live traffic isn't checked while the sample runs: the capture is read once it's finished.

## Sigma rules

[Sigma](https://github.com/SigmaHQ/sigma) is the community's format for detection rules over logs. `yemu update sigma` downloads SigmaHQ's core rules (release `r2026-07-01`, pinned and SHA-256 checked) and converts each one, once, into an SQLite query with [pySigma](https://github.com/SigmaHQ/pySigma); about 900 of the 1,400 apply to what YEMU records. After a run, the sample's events are laid out the way Sysmon names them (process creation, file and registry changes, network connections, DNS, image loads) and every query runs over them, in the locked-down parser worker. The fake internet's HTTP requests stand in for a proxy log.

The report's **Sigma** tab, and the HTML and PDF reports, list each rule that matched with its level, its author, how many events matched and an example. A rule rated high or critical adds +30 to the score, once however many match (`[scoring].sigma_match`); lower levels are shown only. On the calibration corpus and in the [detection benchmark](/docs/scoring/#detection-benchmark)'s 55 benign programs, no benign file matched a high or critical rule, while malicious ones did (e.g. *Linux Reverse Shell Indicator*, *Bypass UAC via CMSTP*). The rules are licensed under the [Detection Rule License 1.1](https://github.com/SigmaHQ/Detection-Rule-License), which asks for the attribution the report shows. `[sigma].enabled = false` turns it off; `yemu doctor` shows the rules in use.
