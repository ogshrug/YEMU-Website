---
title: What a run records
description: Tracing, disk changes, capabilities, memory, network signatures, Sigma, configurations, screenshots and HTTPS.
matches: "0.9.77"
---

Here's where the evidence in a report comes from, and which setting turns each part off. [Scoring](/docs/scoring/) says how much each finding counts.

## Syscall tracing (eBPF)

On Linux, YEMU watches the sample from the kernel with an eBPF program ([bpftrace](https://github.com/bpftrace/bpftrace)). The older way, strace, works like a debugger. Malware can notice that and stop. With eBPF the usual checks (`TracerPid` and `ptrace`) find nothing.

It records the programs that were started, the files that were written, renamed, linked, deleted or had their permissions changed, and the connections and DNS queries. It follows the sample and everything the sample starts.

The guest needs bpftrace 0.20 or newer, an x86-64 kernel with BTF (`/sys/kernel/btf/vmlinux`) and `setpriv`. VMs made since 0.9.19 have all of it. Older ones use strace until you rebuild them, or until you install bpftrace and take the snapshot again.

`[analysis].tracer` is `auto` by default, which uses eBPF where it can and strace elsewhere. `ebpf` does the same and warns you when it has to use strace. `strace` always uses strace.

Two limits to know about. File names and arguments are cut at 200 bytes (strace keeps 256). And if the sample makes system calls faster than the tracer can pass them on, some are lost. The report says how many.

New processes show up in the log while the sample runs. That's a preview, and the full trace is read again at the end. With strace you only see processes at the end.

## Disk changes

YEMU lists the guest's files before the run and again after it, then compares the two. This catches changes made by processes the trace doesn't follow, such as services and scheduled tasks. On Linux it covers `/`, `/tmp`, `/dev/shm`, `/var/tmp` and `/run/user`. On Windows it covers user profiles, `ProgramData`, `Program Files`, `Windows\Temp` and the scheduled-task folders.

New or changed programs and scripts count as **dropped files**. YEMU copies them to `<data>/captures/<id>-dropped/`, up to 20 per run and 16 MB each. Bigger ones are only listed and hashed. Each copy is scanned with YARA and looked up in the [threat intelligence](/docs/threat-intelligence/) lists, and a match scores like one in the sample itself. If a dropped file is on an abuse.ch list, it counts as known malware even when the sample is signed.

The list of changed files is in the report but isn't scored, since the guest's own changes are in it too. Turn this off with `[analysis].disk_diff = false`.

## Screenshots

YEMU takes a screenshot of the guest every 5 seconds and one more when the sample exits. Ransom notes and fake error messages show up here even when the logs say little. If nothing changed on the screen, the frame isn't kept.

You get at most 30 per run plus the last one, saved as PNGs in `<data>/captures/<id>-screens/`. The HTML export has up to 12 of them. Change the timing with `[analysis].screenshot_interval`, or set it to `0` to turn screenshots off.

![The Screenshots tab of a report: a harmless test script's window on the Ubuntu guest](../../../assets/yemu/screenshots.png)

## HTTPS decryption

The fake internet can answer HTTPS as if it were the real server. You then see the whole request: method, host, path, user agent and the start of the body. The report lists it as `HTTPS GET c2.example/gate.php`, and the full URL is checked against the threat-intelligence lists.

For this, the guest trusts a certificate authority that YEMU makes for that run only. It's gone once the snapshot is reverted, and nothing of it stays on your computer.

Programs that use the system's certificates accept it, including curl, wget, Python's `urllib`, PowerShell, .NET, and Edge and Chrome on Windows. Programs with their own list or a pinned certificate refuse, like Python's `requests`, Node and Java. The report then says `certificate refused` and why.

To only log the server's name, set `[fakenet].tls` to `close` or `hold`, or change it on the **Fake internet** page.

## Capabilities (capa)

For Windows and Linux programs, YEMU runs Mandiant's [capa](https://github.com/mandiant/capa). It reads the code and lists what it could do, such as "encode data using XOR" or "inject shellcode", with the matching [MITRE ATT&CK](https://attack.mitre.org) techniques and [MBC](https://github.com/MBCProject/mbc-markdown) behaviours. See the **Capabilities** tab. The HTML, PDF, STIX and MISP exports have it too.

This isn't scored. It says what the code *can* do, and ordinary programs can do many of the same things.

capa needs its [rules](https://github.com/mandiant/capa-rules), which YEMU downloads the first time or when you run `yemu sync-rules`. `yemu doctor` shows whether they're ready. Big programs take minutes, so capa stops after `[analysis].capa_timeout` (300 seconds), and files over 64 MB are skipped. If it was stopped, the **Capabilities** tab says so. Turn it off with `[analysis].capa = false`.

## Memory forensics (Volatility)

When the sample's time is up, YEMU saves the guest's memory to a file on your computer and reads it with [Volatility 3](https://github.com/volatilityfoundation/volatility3). Malware can lie to tools inside the VM. It's much harder to hide from someone reading the memory from outside.

The **Memory** tab shows:

- Injected code, meaning memory that can run but has no file behind it. It adds 35 points when it's in the sample's own processes and can't be explained by a program that writes code as it runs. On Windows that means only a whole PE file counts. On Linux anything does, except in node, java, dotnet, pwsh and mono.
- Hidden processes, which are in memory but missing from the kernel's list. Rootkits do this. 60 points.
- Hooked system calls, which point outside the kernel (Linux only). 60 points.
- The processes and network sockets in memory, with the sample's marked.

Volatility comes with YEMU and has its own [license](https://www.volatilityfoundation.org/license/vsl-v1.0). To use a different copy, set `[memory].volatility`. It runs in a locked-down process like the other parsers.

A 3 GB Linux dump takes a minute or two to read, and the Windows 11 VM's 6 GB takes about three. It happens while YEMU collects the logs, and stops after `[memory].timeout` (900 seconds).

### Dumps on disk

A dump is as big as the guest's memory, 3 GB for the Ubuntu VM. YEMU checks that there's room first, and deletes it after reading unless `[memory].keep_dump` is on.

Any dumps that are left, along with the [process dumps](/docs/what-a-run-records/#process-dumps), are deleted after 7 days (`[memory].cleanup_days`). In **Settings → Memory dumps** you can switch that to manual, see how much space they take, or delete them all. On the command line, `yemu cleanup` deletes the old ones and `yemu cleanup --all` deletes everything. A dump written in the last 10 minutes is left alone, since a run may be using it.

### Symbols

To read a Linux dump, Volatility needs a file that describes that exact kernel. YEMU downloads it once per kernel from [Abyss-W4tcher/volatility3-symbols](https://github.com/Abyss-W4tcher/volatility3-symbols), which covers Ubuntu, Debian, Kali, AlmaLinux and Rocky. For another kernel, make the file with [dwarf2json](https://github.com/volatilityfoundation/dwarf2json) and put it in `<cache>/volatility/linux/`. For Windows, Volatility gets them from Microsoft and YEMU keeps them.

On libvirt, your user must be able to read the dump, which depends on libvirt's settings. Turn all of this off with `[memory].enabled = false`.

## Process dumps

On Linux guests, YEMU also copies the suspicious parts of the sample's own memory. It looks for memory that can run and is either writable or has no file behind it, which is where unpacked or injected code sits.

It takes at most 32 pieces, 16 MB each and 64 MB in all, and saves them in `<data>/captures/<id>-dumps/`. YARA scans them. The **Memory** tab lists each one with its process, address, size and matches. One that holds code counts as injected code, with the same exceptions as above, unless it's a whole program.

Turn it off with `[memory].process_dumps = false`. For Windows guests, Volatility covers this.

## Malware configurations

Many malware families keep their settings encoded inside the program, like which server to call and which key to use. YEMU can decode them for ten families:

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

YEMU checks the sample, the files it dropped and its [process dumps](/docs/what-a-run-records/#process-dumps). A family only counts when its settings decode. That adds 70 points, and the servers in them go into the network IOCs and the threat-intelligence lookups. See the **Config** tab.

None of 1,089 benign files we tried gave a false result. Of 24 real samples from six of these families, 14 decoded. The other ten were droppers or packed builds, whose settings only appear in memory once they run.

To add a family, write a module in `yemu/core/configs/` with a `RULE` and an `extract(data)` function. The field names follow [MaCo](https://github.com/CybercentreCanada/Maco).

## Network signatures (Suricata)

If [Suricata](https://suricata.io) is installed, YEMU runs it over the captured traffic with the [ET Open](https://rules.emergingthreats.net) rules. The **Alerts** tab lists what matched.

An alert of severity 1 adds 15 points, once per run (`[scoring].suricata_alert`). ET Open's `INFO`, `POLICY` and `HUNTING` rules don't count, because they also match ordinary traffic such as the guest's own update checks.

You install Suricata yourself. On Ubuntu that's `sudo apt install suricata`. On Windows, use the installer from suricata.io, which needs [Npcap](https://npcap.com). Then run `yemu update suricata` to get the rules. It uses `suricata-update`, which you can install with `pip install suricata-update`. `yemu doctor` shows what was found.

Suricata can't see inside HTTPS. If you use [HTTPS decryption](/docs/what-a-run-records/#https-decryption), YEMU runs it a second time over the decrypted requests and lists those alerts as **decrypted HTTPS**.

It only runs after the sample has finished. Turn it off with `[suricata].enabled = false`.

## Sigma rules

[Sigma](https://github.com/SigmaHQ/sigma) rules describe suspicious patterns in logs. `yemu update sigma` downloads SigmaHQ's core rules (release `r2026-07-01`) and converts them. About 900 of the 1,400 apply to what YEMU records. After a run, they're checked against the sample's processes, files, registry changes, connections, DNS queries and the fake internet's requests.

The **Sigma** tab lists each rule that matched, with its level, author and an example. One rated high or critical adds 30 points, once however many match (`[scoring].sigma_match`). Lower ones are only shown. In our tests no benign file matched a high or critical rule, on the calibration corpus or the [detection benchmark](/docs/scoring/#detection-benchmark)'s 55 benign programs.

The rules are under the [Detection Rule License 1.1](https://github.com/SigmaHQ/Detection-Rule-License), which is why the report names their authors. Turn it off with `[sigma].enabled = false`.
