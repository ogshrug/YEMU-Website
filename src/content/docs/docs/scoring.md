---
title: Scoring
description: Every finding YEMU scores, its points, the verdict thresholds and how the weights are calibrated.
matches: "0.9.75"
---

Every analysis gets a score from 0 to 100 and one of three verdicts:

| Score | Verdict |
|---|---|
| Under 30 | **clean** |
| 30 to 69 | **suspicious** |
| 70 or more | **malicious** |

`clean` means YEMU saw nothing suspicious. The file could still be dangerous. See [Evasion in the threat model](/security/#residual-risks-what-the-analyst-must-manage).

## What is scored

Only the sample and what it started are scored. The guest's own background traffic is in the report, but it doesn't count.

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

Addresses written in the file are looked up too, so a known C2 server counts even if the sample never got to contact it.

## What is never scored

Installing a package with `apt` or `dpkg` does a lot by itself, so that isn't scored. Neither is `sudo` checking a password, the guest's own DNS, or the sample deleting files it made.

## Weights and thresholds

The score stops at 100. If you disagree with a weight or a threshold, change it in the [`[scoring]`](/docs/configuration/#scoring) section of the config. Each analysis keeps the weights it was scored with.

## Calibration

The default weights are tuned on 127 real analyses, which are in the YEMU repo under `tests/corpus`. They're a mix of ordinary installers (Zoom, Firefox, Git, 7-Zip and so on), harmless scripts, imitations of common malware tricks, and 70 runs from the [detection benchmark](/docs/scoring/#detection-benchmark), which has real malware in it. A test checks that every one still gets the verdict it should.

We left out 10 malware runs because their trace shows nothing. The sample had noticed the VM, or needed something it didn't get, so no weights could have caught it.

Another 40 runs are kept apart in `tests/corpus/heldout` and never used for tuning, so they show how the weights do on files they haven't seen. They get 38 of 40 right: all 20 benign files are clean, and 18 of 20 malware samples are suspicious or malicious. Don't pass that folder to `--search`.

```bash
yemu calibrate export 42 --expect clean --name my-installer   # add an analysis to a corpus
yemu calibrate run                     # score a corpus (default: <data>/corpus) with your [scoring] weights
yemu calibrate run tests/corpus/heldout    # how the weights do on runs they weren't tuned on
yemu calibrate run tests/corpus --search   # try weight sets and show the ones with the fewest wrong verdicts
```

When an update changes the default weights, yours change too, except for the ones you set yourself.

## Detection benchmark

`yemu benchmark` tells you how often YEMU is right on real files. You give it a list of files and the verdict each one should get. It runs them one at a time and writes a table of the results.

```bash
yemu benchmark set.json                 # results in <data>/benchmark/set/results.md and results.json
yemu benchmark set.json --fresh         # run every file again (default: only those not done yet)
yemu benchmark set.json --rescore       # score the finished runs again with the current weights (runs nothing)
```

The list is a JSON file like the one below. For each file it has the SHA-256, the verdict you expect (one or several of `clean`, `suspicious` and `malicious`) and the family. YEMU looks in `samples_dir` for `<sha256>.zip`, `<sha256>.7z` or `<sha256>`, which is how MalwareBazaar names its downloads, or for the name in `file`. The file that runs must have the SHA-256 you listed.

You can set `vm`, `snapshot`, `wait`, `password` and `member` for one file or for the whole list.

```json
{"samples_dir": "samples", "wait": 120,
 "samples": [{"sha256": "<64 hex digits>", "expect": "malicious", "family": "Mirai", "vm": "ubuntu-clean"},
             {"sha256": "<64 hex digits>", "file": "7z2408-x64.exe", "expect": "clean", "family": "benign", "vm": "win11"}]}
```

The results show how much malware was caught, how many benign files were wrongly flagged, which files YEMU got wrong and how long a verdict took on average. Runs that failed or timed out are left out, and tried again next time.

Results are saved after each file, so you can stop a long benchmark and carry on later. After you change `[scoring]`, `--rescore` scores the finished runs again in seconds and marks each verdict that changed.

Don't put lists or results that name real samples in the repository. To try it out safely, use `tests/corpus/benchmark/mock-manifest.json`, which runs harmless scripts on the mock backend.
