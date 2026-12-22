---
title: Scoring
description: Every finding YEMU scores, its points, the verdict thresholds and how the weights are calibrated.
matches: "0.9.74"
---

Every analysis gets a score from 0 to 100 and one of three verdicts:

| Score | Verdict |
|---|---|
| Under 30 | **clean** |
| 30 to 69 | **suspicious** |
| 70 or more | **malicious** |

A `clean` verdict means nothing was observed, not that the file is safe. See [Evasion in the threat model](/security/#residual-risks-what-the-analyst-must-manage).

## What is scored

Only activity from the sample's own process tree (eBPF or strace on Linux, Process Monitor on Windows) is scored. Background traffic from the guest OS shows up in the PCAP as IOCs, but it doesn't count.

| Finding | Points |
|---|---|
| YARA matches (static or in memory; each rule counts once) | Up to +80, times the square of the surest rule's `score` meta (0–100): a rule rated 90 gives +65, one rated 30 gives +7. Unrated rules count as 75 (+45). YEMU's loose built-in heuristics are rated 10–75, and their matches in memory aren't scored. +10 more if over 3 rules rated 50 or higher matched |
| Connection to a public IP address | +15 |
| Suspicious behaviour: reading sensitive files (`/etc/shadow`, SSH keys, browser logins, ...); running downloaders, interpreters or system tools (`curl`, `wget`, `nc`, `python`, `bitsadmin`, `rundll32`, ...; each tool once); spawning a shell; deleting files the sample didn't make | +5 each, max +20 |
| Persistence: cron, systemd units, init scripts, shell profiles, `ld.so.preload`, `authorized_keys`, Run keys, the Startup folder, scheduled tasks, services | +20 |
| Behaviour chain: a combination benign software rarely shows. Downloaded a file and ran it; dropped and ran a hidden file; deleted itself; downloaded then set up autostart; hid a file and set up autostart; piped a download into a shell; wiped shell history; collected data into a hidden file and uploaded it; ran a script straight from a URL (`regsvr32 /i:http`, `mshta http`) | +45 each |
| Strong chain: decisive on its own. Gave a network connection a shell (reverse shell); read credentials or browser data, then connected out; planted an SSH key; deleted many user files; replaced files with encrypted copies; ran under a kernel thread's name (`[kworker/0:2]`) | +60 each |
| [Threat intelligence](/docs/threat-intelligence/): the sample contacted an IP, domain or URL on an abuse.ch list | +60 |
| Threat intelligence: the sample's own SHA-256 is on an abuse.ch list | +70 |
| A hash hit, but the sample is validly signed (Windows guests check its Authenticode signature before it runs). Campaigns ship real tools alongside their payload (ClickFix and PuTTY), so the hit is reported but not scored as malware | +15 instead |
| Static signal in the file itself: an ELF without section headers, a UPX-packed ELF, a PE entry point outside every section, or imports for writing into and running code in another process | +15 each, max +30 |
| [Memory forensics](/docs/what-a-run-records/#memory-forensics-volatility): the sample's processes hold code in memory that no file backs (injected or unpacked; on Windows only a whole PE file counts, since .NET's JIT does the rest) | +35 |
| Memory forensics: a process hidden from the kernel's process list, or a system call that points outside the kernel (a rootkit) | +60 |
| [Malware configuration](/docs/what-a-run-records/#malware-configurations): a known family's configuration (C2 addresses, keys) decoded and checked in the sample, a dropped file or a memory dump | +70 |
| [Sigma](/docs/what-a-run-records/#sigma-rules): a rule rated high or critical matched the sample's events (once, however many match) | +30 |
| [Suricata](/docs/what-a-run-records/#network-signatures-suricata): an alert of severity 1, outside ET Open's `INFO`, `POLICY` and `HUNTING` rules (once) | +15 |

URLs and IP addresses written in the sample's file are looked up in the threat-intelligence lists too, so a listed C2 address counts even when the sample never got to contact it. The report's **Static** tab shows the file's type, architecture, entropy, sections, imports, packer, appended data, signature block and embedded indicators.

## What is never scored

Some activity is never scored: work done by `apt` and `dpkg` on the sample's behalf (their hooks start services), `sudo` checking a password, the guest's own DNS, and tidying files the sample made itself.

## Weights and thresholds

The score is capped at 100. You can change every weight and threshold in the `[scoring]` section of the config file. Each analysis stores the weights it was scored with and the list of reasons. The report's **Why this verdict** section shows that list.

## Calibration

The default weights are tuned against a corpus of real traces in `tests/corpus`: 127 analyses from the real VMs. It covers real installers (Zoom, Firefox, Git, 7-Zip, Notepad++, PuTTY, Sysinternals, rustup, Docker, nvm, uv, Deno, Debian packages, ...), benign scripts, and imitations of common malware techniques (droppers, miners, reverse shells, stealers, ransomware, wipers, loaders, masquerading, Run keys, Startup scripts). The imitations' sources are in `tests/corpus/samples`. A test checks that every case still gets its expected verdict.

70 of the cases are real runs from the [detection benchmark](/docs/scoring/#detection-benchmark): Windows and Linux malware (AgentTesla, Formbook, Lumma, RedLine, Remcos, AsyncRAT, njRAT, XWorm, Quasar, Snake Keylogger, DarkGate, Amadey, Mirai, Gafgyt, XorDDoS, Tsunami, coin miners) and benign programs and installers, some of which look suspicious. Benign files that YEMU calls suspicious are expected as "clean or suspicious". Malware is expected as "suspicious or malicious". 10 malware runs are left out because their trace alone shows nothing (the sample saw the VM, or needed something it didn't get), so no weights could pass them.

A further 40 runs, picked by hash (SHA-256 starting 0 to 3) before anything was tuned, are held out in `tests/corpus/heldout`. They are never used to tune weights; don't pass that folder to `--search`. They say how well the weights do on traces they weren't fitted to: 38 of 40 right (20 of 20 benign files clean, 18 of 20 malware suspicious or malicious). A test fails if that drops.

```bash
yemu calibrate export 42 --expect clean --name my-installer   # add an analysis to a corpus
yemu calibrate run                     # score a corpus (default: <data>/corpus) with your [scoring] weights
yemu calibrate run tests/corpus/heldout    # how the weights do on runs they weren't tuned on
yemu calibrate run tests/corpus --search   # try weight sets and show the ones with the fewest wrong verdicts
```

When a YEMU update changes the default weights, weights you left at the old defaults move to the new ones. Weights you changed are kept (`[scoring].weights_version` records this).

## Detection benchmark

The calibration corpus says whether the weights still give the same verdicts. `yemu benchmark` says how often YEMU is right on real files: it runs a labelled set through the whole pipeline, one at a time, and writes a table of the verdicts.

```bash
yemu benchmark set.json                 # results in <data>/benchmark/set/results.md and results.json
yemu benchmark set.json --fresh         # run every file again (default: only those not done yet)
yemu benchmark set.json --rescore       # score the finished runs again with the current weights (runs nothing)
```

The manifest lists each file's SHA-256, the verdict it should get (`clean`, `suspicious`, `malicious`, or a list of them) and its family or tag. Files are found in `samples_dir` as `<sha256>.zip`, `<sha256>.7z` or `<sha256>`, the way MalwareBazaar names its downloads, or by `file`. Archives are unpacked like `yemu analyze` does, and the file that runs must have the listed SHA-256. `vm`, `snapshot`, `wait`, `password` and `member` can be set per file or for the whole set.

```json
{"samples_dir": "samples", "wait": 120,
 "samples": [{"sha256": "<64 hex digits>", "expect": "malicious", "family": "Mirai", "vm": "ubuntu-clean"},
             {"sha256": "<64 hex digits>", "file": "7z2408-x64.exe", "expect": "clean", "family": "benign", "vm": "win11"}]}
```

The table gives verdict accuracy, the malware detection rate, the false-positive rate on benign files, the false positives and false negatives, malware that was only called suspicious, runs that failed or timed out (left out of the rates and run again next time), the average time to verdict, and the misses by family. Results are saved after each file, so a long benchmark can be stopped and resumed. After changing `[scoring]`, `--rescore` scores the stored runs again in seconds and writes `rescored/results.md`, which marks each verdict that changed. Keep manifests and results that name real samples out of the repository; `tests/corpus/benchmark/mock-manifest.json` runs the project's harmless imitations on the mock backend.
