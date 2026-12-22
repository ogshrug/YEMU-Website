---
title: Configuration
description: Every section and key of YEMU's config.toml, with its default.
matches: "0.9.74"
tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 }
---

YEMU works without a config file. To change something, use the desktop app's **Settings** page, or edit `config.toml`:

```bash
yemu config --init    # writes a commented config.toml with the defaults
yemu config           # shows the effective settings
yemu paths            # shows where the file is
```

If `config.toml` can't be parsed, or a value has the wrong type or an unknown choice (for example `timeout = "900"` or `backend = "qemuu"`), YEMU stops with a `Config error:` naming the file and the key instead of running on defaults. `yemu paths` and `yemu config --init --force` still work, so you can find or reset the file.

A few keys weaken the isolation or change what samples can reach. Read [Safety](/security/#safety) before changing `allow_internet`, `relay_proxy`, `isolate_parsers` or `run_as_root`.

## vm

| Key | Default | What it does |
|---|---|---|
| `backend` | `"auto"` | `auto`, `libvirt`, `qemu` or `mock`. `auto` picks the first one that works |
| `default_vm` | `"ubuntu-clean"` | VM used when you don't name one |
| `default_snapshot` | `"clean-baseline"` | Snapshot each run reverts to |
| `agent_timeout` | `300` | Seconds to wait for the guest agent |
| `presets` | `["browser", "pdf", "archive"]` | Software new VMs get. `office` can be added. See [Lived-in guests](/docs/prepare-a-vm/#lived-in-guests) |
| `furnish` | `true` | New VMs get an owner, documents, recent files and browser history |

## qemu

| Key | Default | What it does |
|---|---|---|
| `bin_dir` | `""` | Folder where QEMU is installed. Empty: the PATH and the usual folders |
| `accel` | `"auto"` | `auto`, `whpx`, `kvm`, `hvf` or `tcg` |
| `extra_args` | `[]` | Extra QEMU arguments |
| `disguise` | `true` | The guest sees an ordinary PC's firmware, board, disk and (Windows guests on WHPX) processor names instead of QEMU's. See [Anti-evasion](/docs/anti-evasion/) |
| `memory_snapshots` | `true` | On KVM, snapshots keep the running guest's memory, so a run starts in seconds instead of booting. WHPX can't do this |

## network

| Key | Default | What it does |
|---|---|---|
| `name` | `"malware-analysis"` | The isolated libvirt network |
| `allow_internet` | `false` | Lets samples run on a libvirt VM whose network can reach out. QEMU's NAT is always refused. This exposes live infrastructure to the sample |
| `fake_internet` | `true` | Answers the sample's DNS and TCP inside the guest and logs what it asked for. Needs `python3` and `nft` in a Linux guest |

## fakenet

What the fake internet answers. The desktop app's **Fake internet** page edits all of it.

| Key | Default | What it does |
|---|---|---|
| `answer_ip` | `"203.0.113.1"` | Every name without an override resolves here |
| `unknown_names` | `"fake"` | `fake`, or `nxdomain` so that only listed names resolve |
| `dns_ttl` | `60` | TTL of the DNS answers, in seconds |
| `dns_overrides` | `[]` | `[[fakenet.dns_overrides]]` tables: `name` (wildcards allowed) and `ip`. An empty `ip` answers NXDOMAIN |
| `tcp_ports` | `[]` | Ports to answer. Empty: every port |
| `http_status` | `200` | Default HTTP response: status |
| `http_content_type` | `"text/html"` | Default HTTP response: content type |
| `http_headers` | `[]` | Default HTTP response: extra headers, as `"Name: value"` |
| `http_body` | `""` | Default HTTP response: body |
| `http_rules` | `[]` | `[[fakenet.http_rules]]` tables: `host` and `path` wildcards, `status`, `content_type`, `body`. The first match wins |
| `tls` | `"decrypt"` | `decrypt` answers HTTPS with a certificate the guest trusts and logs the request; `close` and `hold` only log the server name. See [HTTPS decryption](/docs/what-a-run-records/#https-decryption) |
| `unknown_ips` | `"ask"` | Windows guests, a connection to a hard-coded address: `ask` (desktop app), `answer` or `fail`. See [Windows 11 guests](/docs/windows-guests/#connections-to-hard-coded-addresses) |
| `relay_proxy` | `""` | `socks5://host:port`, `http://host:port` or `direct`. When set, the question above also offers to send that one connection to the real internet. QEMU backend only |
| `banners` | `[]` | `[[fakenet.banners]]` tables: `port`, and `text` sent on connect |
| `read_timeout` | `10` | Seconds to wait for a client's first bytes |
| `capture_bytes` | `64` | Bytes of each request body or raw payload kept in the log |
| `max_log_mb` | `5` | Size limit of the fake internet's log |

## internet

The exits for [a run with the real internet](/docs/real-internet/). Setting them gives no sample the internet: each run has to ask for it.

| Key | Default | Meaning |
|---|---|---|
| `tor_proxy` | `"socks5://127.0.0.1:9050"` | Your Tor's SOCKS address. Tor Browser listens on 9150 |
| `proxy` | `""` | `socks5://host:port` or `http://host:port`. `direct` is refused |
| `vpn` | `""` | The name of your VPN's network adapter, such as `"ProTUN"` for Proton VPN. Connections are tied to it |
| `refuse_names` | a list | Names that get no answer: the guest system's own updates and telemetry |

## analysis

| Key | Default | What it does |
|---|---|---|
| `execution_wait` | `60` | Most seconds a sample runs; logs are collected as soon as it exits. Per run: `--wait`, or **Run for**. Interactive sessions have no limit |
| `timeout` | `900` | Hard limit for a whole analysis, in seconds. The VM is powered off after it. Interactive sessions have no limit |
| `simulate_user` | `true` | Moves and clicks the guest's mouse while the sample runs |
| `interactivity` | `true` | Opens attachments, follows links and clicks through dialogs. See [Automated interactivity](/docs/interactive-sessions/#automated-interactivity) |
| `screenshot_interval` | `5` | Seconds between [screenshots](/docs/what-a-run-records/#screenshots). `0` turns them off |
| `max_screenshots` | `30` | Screenshots per analysis, plus one when the sample exits |
| `parallel` | `1` | Analyses of one VM at a time, 1 to 16. See [Parallel analyses](/docs/command-line/#parallel-analyses) |
| `max_sample_mb` | `0` | Larger samples are refused. `0`: no limit, but the VM's free space is still checked |
| `max_events` | `20000` | Behaviour events stored per analysis |
| `max_pcap_mb` | `200` | Larger captures aren't copied back to the host |
| `isolate_parsers` | `true` | The sample, guest logs and captures are parsed in a separate locked-down process. Turn it off for debugging only. See the [threat model](/security/#threat-model) |
| `parser_timeout` | `300` | Seconds per parser run |
| `parser_memory_mb` | `2048` | Memory limit of the parser process |
| `disk_diff` | `true` | Compares the guest's files before and after the run. See [Disk changes](/docs/what-a-run-records/#disk-changes) |
| `capa` | `true` | Runs capa on PE and ELF samples. See [Capabilities](/docs/what-a-run-records/#capabilities-capa) |
| `capa_timeout` | `600` | Seconds capa may take |
| `capa_memory_mb` | `4096` | Memory limit for capa |
| `tracer` | `"auto"` | Linux guests: `auto`, `ebpf` or `strace`. See [Syscall tracing](/docs/what-a-run-records/#syscall-tracing-ebpf) |
| `run_as_root` | `false` | Runs samples as root in the guest instead of the unprivileged `analyst` |
| `windows_defender` | `false` | Windows guests: Defender's real-time protection |
| `windows_defender_scan` | `false` | Windows guests: whether Defender may scan the sample |
| `archive_passwords` | `["infected", "malware", "virus"]` | Tried in order on a protected zip or 7z. See [Archives](/docs/archives/) |
| `guest_timezone` | `""` | The guest's time zone for every run, such as `Europe/Berlin`. Empty: the VM's own. Per run: `--timezone` |
| `guest_locale` | `""` | The guest's locale for every run, such as `de-DE`. Per run: `--locale` |
| `reboot` | `false` | Windows guests: restart once after the sample's wait. Per run: `--reboot` |
| `reboot_wait` | `120` | Seconds to keep watching after the restart |
| `openers` | `[]` | `[[analysis.openers]]` tables: `ext`, `os`, `program` and `args`. See below |

### Opening files with your own program

**Open files with** in Settings (or `[[analysis.openers]]` in the config) picks the program that opens a file type in the guest. In an automatic run it takes the place of running the sample (Linux) or of its usual program (Windows: `cmd` for `.bat`, `wscript` for `.js`, and so on). Each row has the type (`.pdf`), the guest (`linux` or `windows`), the program and its arguments, where `{file}` is the sample's path, quoted by YEMU (left out, it goes at the end). The longest matching type wins (`.tar.gz` before `.gz`).

```toml
[[analysis.openers]]
ext = ".pdf"
os = "linux"
program = "evince"
args = "{file}"
```

The program runs as the sample would: as the unprivileged `analyst`, under the tracer, and on Windows inside the sample's process tree (its command line names the sample), so what it does is scored.

## scoring

Points per finding, and the verdict thresholds. [Scoring](/docs/scoring/) explains each one.

| Key | Default | What it does |
|---|---|---|
| `weights_version` | `3` | Set by YEMU, so weights left at old defaults move to new ones |
| `yara_match` | `80` | YARA matches, times the square of the surest rule's confidence |
| `yara_many_bonus` | `10` | Added when many rules matched |
| `yara_many_threshold` | `3` | How many rules count as many |
| `suspicious_syscall_each` | `5` | Each suspicious behaviour |
| `suspicious_syscall` | `20` | Most points suspicious behaviour can add |
| `network_c2` | `15` | Connected to a public address |
| `file_persistence` | `20` | Persistence |
| `behaviour_chain` | `45` | Each behaviour chain |
| `behaviour_chain_strong` | `60` | Each strong chain |
| `threat_intel_network` | `60` | Contacted an address on an abuse.ch list |
| `threat_intel_sample` | `70` | The sample's hash is on an abuse.ch list |
| `threat_intel_signed` | `15` | The same, when the sample is validly signed |
| `static_signal` | `15` | Each static signal in the file, two at most |
| `malware_config` | `70` | A known family's configuration was decoded |
| `memory_injection` | `35` | Code in memory that no file backs |
| `memory_rootkit` | `60` | A hidden process or a hooked system call |
| `sigma_match` | `30` | A Sigma rule rated high or critical matched, once |
| `suricata_alert` | `15` | A Suricata alert of severity 1, once |
| `suspicious_threshold` | `30` | Lowest score for `suspicious` |
| `malicious_threshold` | `70` | Lowest score for `malicious` |

## rules

See [YARA rules](/docs/updates-and-rules/#yara-rules).

| Key | Default | What it does |
|---|---|---|
| `sources` | YARA Forge `core` | One `[[rules.sources]]` table per rule set |
| `auto_update` | `true` | Syncs in the background when a set is older than the interval |
| `update_interval_days` | `7` | Days between syncs |
| `max_download_mb` | `100` | Size limit per source |

## url

See [Analyze a URL](/docs/urls/).

| Key | Default | What it does |
|---|---|---|
| `proxy` | `""` | `socks5://host:port` or `http://host:port`. Empty or `direct`: fetches from this computer |
| `user_agent` | `""` | Empty: a current Chrome on Windows |
| `max_redirects` | `10` | HTTP redirects, plus pages that send the browser on |
| `max_mb` | `100` | Size limit of a download |
| `timeout` | `30` | Seconds per request |
| `follow_downloads` | `true` | Follows a page's refresh, script redirect or download link |

## intel

See [Threat intelligence](/docs/threat-intelligence/).

| Key | Default | What it does |
|---|---|---|
| `enabled` | `true` | Matches analyses against the abuse.ch lists, on your computer |
| `feeds` | `["feodo", "threatfox", "urlhaus"]` | The lists to use. ThreatFox and URLhaus need `auth_key` |
| `auth_key` | `""` | abuse.ch Auth-Key. `YEMU_ABUSECH_KEY` overrides it |
| `auto_update` | `true` | Downloads the lists in the background |
| `update_interval_hours` | `24` | Hours between downloads |
| `max_download_mb` | `200` | Size limit of a download |

## enrichment

Online lookups of the sample's SHA-256, never the file. Off by default. See [Online hash lookups](/docs/threat-intelligence/#online-hash-lookups-virustotal-malwarebazaar).

| Key | Default | What it does |
|---|---|---|
| `malwarebazaar` | `false` | Looks the hash up on MalwareBazaar, with the `[intel]` `auth_key` |
| `virustotal` | `false` | Looks the hash up on VirusTotal |
| `virustotal_key` | `""` | VirusTotal API key. `YEMU_VIRUSTOTAL_KEY` overrides it |
| `virustotal_min_detections` | `5` | Engines that must flag the sample before it counts as known malware |
| `timeout` | `20` | Seconds per lookup |

## memory

See [Memory forensics](/docs/what-a-run-records/#memory-forensics-volatility) and [Process dumps](/docs/what-a-run-records/#process-dumps).

| Key | Default | What it does |
|---|---|---|
| `enabled` | `true` | Dumps the guest's RAM and reads it with Volatility 3 |
| `volatility` | `""` | The `vol` program to run: a name on the PATH or a full path. Empty: YEMU finds it |
| `timeout` | `900` | Seconds for all of Volatility's checks |
| `keep_dump` | `false` | Keeps the dump, which is as big as the guest's RAM |
| `process_dumps` | `true` | Linux guests: copies the sample's suspicious memory regions out |
| `cleanup` | `"auto"` | `auto` deletes old dumps, `manual` keeps them until you delete them |
| `cleanup_days` | `7` | Age at which `auto` deletes a dump |
| `symbols_index` | `""` | Index of Linux kernel symbols. Empty: Abyss-W4tcher/volatility3-symbols |

## suricata

Suricata is installed separately. See [Network signatures](/docs/what-a-run-records/#network-signatures-suricata).

| Key | Default | What it does |
|---|---|---|
| `enabled` | `true` | Runs when Suricata and its rules are found |
| `path` | `""` | The `suricata` program: a name on the PATH or a full path. Empty: the PATH, then `C:\Program Files\Suricata` |
| `rules` | `""` | The folder with `suricata.rules`. Empty: YEMU's own, filled by `yemu update suricata` |
| `timeout` | `300` | Seconds per pass |
| `memory_mb` | `3072` | Memory limit |

## sigma

| Key | Default | What it does |
|---|---|---|
| `enabled` | `true` | Runs once `yemu update sigma` has fetched the rules. See [Sigma rules](/docs/what-a-run-records/#sigma-rules) |

## updates

See [YEMU itself](/docs/updates-and-rules/#yemu-itself).

| Key | Default | What it does |
|---|---|---|
| `check_on_startup` | `true` | The desktop app checks GitHub for a newer release |
| `include_prereleases` | `false` | Also offers prereleases |
| `check_interval_hours` | `24` | Hours between checks |

## ui

| Key | Default | What it does |
|---|---|---|
| `theme` | `"system"` | `system`, `light` or `dark` |
| `accent` | `"terracotta"` | `terracotta`, `deep-teal`, `violet` or `cyan` |
