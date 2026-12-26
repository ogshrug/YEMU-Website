---
title: Scoring
description: Every finding YEMU scores, its points, the verdict thresholds and how the weights are calibrated.
matches: "0.9.78"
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
| A YARA rule matched, in the file or in memory | Up to +80. It depends on how sure the best rule is (its `score`, 0 to 100): a rule rated 90 gives +65 and one rated 30 gives +7. Rules without a rating count as 75, which gives +45. You get +10 more if over 3 rules rated 50 or higher matched. YEMU's own loose rules are rated 10 to 75 and don't count when they match in memory |
| It connected to a public IP address | +15 |
| It did something suspicious: read sensitive files (`/etc/shadow`, SSH keys, browser logins), used a downloader, interpreter or system tool (`curl`, `wget`, `nc`, `python`, `bitsadmin`, `rundll32` and others, once per tool), opened a shell, or deleted files it didn't make | +5 each, max +20 |
| It set itself to start again: cron, systemd, init scripts, shell profiles, `ld.so.preload`, `authorized_keys`, Run keys, the Startup folder, scheduled tasks or services | +20 |
| It copied itself somewhere under another name (unless it's validly signed), ran a program straight from memory, tried four or more autostart places it has no rights to, or went to Dropbox, Pastebin or a similar site for a file somebody shared there | +45 each, or +60 for a program from memory that poses as a system one |
| It did two things that normal programs rarely combine: downloaded a file and ran it, dropped a hidden file and ran it, downloaded or hid a file and set up autostart, piped a download into a shell, or collected data in a hidden file and uploaded it. Deleting itself, wiping the shell history and running a script straight from a URL (`regsvr32 /i:http`, `mshta http`), running an AutoIt script it brought along, starting copies of itself over and over, looking for a server on both Telegram and Steam, going through a list of six or more servers, asking several services for its own public address, logging in to an IRC server as bots do, and quitting within seconds after looking for a sandbox count here too | +45 each |
| It did something that's enough on its own: opened a reverse shell, read credentials or browser data and then connected out, planted an SSH key, deleted many of the user's files, replaced files with encrypted copies, or ran under the name of a kernel thread or system program (`[kworker/0:2]`, `/usr/sbin/sshd`) | +60 each |
| It contacted an address on an abuse.ch list ([Threat intelligence](/docs/threat-intelligence/)) | +60 |
| Its SHA-256 is on an abuse.ch list | +70 |
| Its SHA-256 is on a list, but the file is validly signed (checked on Windows guests). Criminals sometimes ship real tools like PuTTY next to their malware, so this alone doesn't make it malware. A listed file it installs isn't counted at all if the same publisher signed that too | +15 instead |
| The file itself looks odd: an ELF without section headers or packed with UPX, a PE that starts outside its sections, or imports for running code in another process | +15 each, max +30 |
| It carries a signature that was made for another file: copied from it, or the file was changed after signing | +35 |
| It has injected or unpacked code in memory ([Memory forensics](/docs/what-a-run-records/#memory-forensics-volatility)). On Windows only a whole PE file counts, because .NET and others keep such memory too | +35 |
| Memory forensics found a hidden process or a hooked system call, which means a rootkit | +60 |
| The settings of a known malware family were decoded from the sample, a dropped file or a memory dump ([Malware configurations](/docs/what-a-run-records/#malware-configurations)) | +70 |
| A [Sigma](/docs/what-a-run-records/#sigma-rules) rule rated high or critical matched | +30, once |
| [Suricata](/docs/what-a-run-records/#network-signatures-suricata) raised an alert of severity 1, not counting ET Open's `INFO`, `POLICY` and `HUNTING` rules | +15, once |

Addresses written in the file are looked up too, so a known C2 server counts even if the sample never got to contact it.

If a Windows file has a valid publisher signature, going online, setting up autostart and other small signs add at most 25 points together, and downloading a file to run or autostart it, or contacting many servers, adds nothing. Real installers and updaters do all of that. A YARA match in a program the same publisher signed counts as a rule rated 50 at most. Everything else counts in full, because malware is sometimes signed too.

## What is never scored

Installing a package with `apt` or `dpkg` does a lot by itself, so that isn't scored. Neither is `sudo` checking a password, the guest's own DNS, a browser using its own profile, an installer clearing old packages from Windows' package cache, or the sample deleting files it made.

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

You can set `vm`, `snapshot` and `wait` for one file or for the whole list, and `password` and `member` for one file. Without `wait`, each file runs for up to 120 seconds, whatever your config says.

```json
{"samples_dir": "samples", "wait": 120,
 "samples": [{"sha256": "<64 hex digits>", "expect": "malicious", "family": "Mirai", "vm": "ubuntu-clean"},
             {"sha256": "<64 hex digits>", "file": "7z2408-x64.exe", "expect": "clean", "family": "benign", "vm": "win11"}]}
```

The results show how much malware was caught, how many benign files were wrongly flagged, which files YEMU got wrong and how long a verdict took on average. Runs that failed or timed out are left out, and tried again next time.

The results also say what they were measured with: the YEMU version, how long files ran, and which of capa, memory forensics, Suricata and Sigma were used or failed. YEMU warns you before it starts if files run for under a minute or one of those is missing, because the numbers would come out too low.

Results are saved after each file, so you can stop a long benchmark and carry on later. After you change `[scoring]`, `--rescore` scores the finished runs again in seconds and marks each verdict that changed.

Don't put lists or results that name real samples in the repository. To try it out safely, use `tests/corpus/benchmark/mock-manifest.json`, which runs harmless scripts on the mock backend.
