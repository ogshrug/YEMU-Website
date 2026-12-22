---
title: Desktop app
description: The pages of the YEMU desktop app, its shortcuts and its themes.
matches: "0.9.74"
---

```bash
yemu gui              # or the yemu-gui launcher
```

The app is the same on Windows and Linux. These screenshots come from the YEMU repo, and may be a few releases behind.

![The Analyze page after a run on an Ubuntu guest, light theme: the sample and VM on the left, the finished stages, the score and the log on the right](../../../assets/yemu/analyze-light.png)

## Analyze

Drag a file onto the drop zone (or click to browse; a zip or 7z is opened and you pick the file inside it to run, see [Archives](/docs/archives/)), or paste a URL and **Fetch** it (see [Analyzing a URL](/docs/urls/)), pick the VM and snapshot, set how long it may run, and optionally turn on PCAP or an [interactive session](/docs/interactive-sessions/).

While it runs, a stage tracker (revert, inject, execute, memory scan, collect, score) shows progress, with two buttons:

- **Close and report** (orange) ends the sample's time now, then collects and scores what was recorded.
- **Stop and kill** (red) powers the VM off and discards the run, with no report.

You can't change the sample or the VM during a run. Below the tracker, **Live analysis** shows the process tree, network connections, file and registry changes (reads are hidden until you tick **Show reads**), detections (YARA hits and the behaviour findings) and the score so far, as the run reports them, above the live log. The score so far leaves out capa, memory forensics and lookups, which come at the end. When it finishes, a result card shows the score and verdict.

## History

Every analysis, with verdict counts, search by file name or ID, and a verdict filter. Press Enter in the search box to search inside every analysis (see [Search](/docs/search/)); a **Found** column shows what matched. Double-click a row or press Enter to open its report. **Delete** removes the selected analyses with their reports, captures, screenshots and dropped files.

## Report

Score gauge and verdict. Hashes and times. Counts of YARA hits, processes, file operations and network IOCs. **Why this verdict** lists every finding that added to the score.

The tabs:

| Tab | What it shows |
|---|---|
| **Overview** | **Why this verdict**, and the process tree: the sample's processes and what each one started |
| **Graph** | Processes, the files they dropped and the hosts they reached, with arrows for spawn, injection, file drop, running a dropped file and connections. Click a node to see its events |
| **YARA** | Matches, with the matched strings |
| **ATT&CK** | The MITRE ATT&CK techniques by tactic. What the sample did in the run is kept apart from what capa says its code could do |
| **Static** | The file's type, architecture, entropy, sections, imports, packer, appended data, signature block and embedded indicators |
| **Capabilities** | What capa found in the code, mapped to MITRE ATT&CK |
| **Behaviour** | A filterable timeline of files, processes, network and, for Windows samples, registry |
| **Files** | What the sample and the disk diff changed |
| **Network** | Network IOCs |
| **Similar** | Earlier analyses that look like this one |
| **Screenshots** | The guest's screen while the sample ran |
| **Raw JSON** | The whole record |

When there is something to show, the report also has **Interaction**, **Memory**, **Config**, **Alerts** and **Sigma** tabs. See [What a run records](/docs/what-a-run-records/).

Export to PDF, JSON, a one-file HTML report, a STIX 2.1 bundle or a MISP event.

## VMs

Shows the backend and its acceleration, and each VM's state and snapshots. Create a VM (with live progress), start, stop, open its screen with **Console**, or delete it. It warns you when a Windows VM's [90-day evaluation](/docs/windows-guests/#when-the-evaluation-expires) is about to end.

![The VMs page](../../../assets/yemu/vms.png)

## YARA rules

Built-in rules (read-only), your own rules and synced rule sets, in an editor with syntax highlighting. **Validate** compiles the rule, and saving also checks it. Synced sets are read-only, because each update replaces them. **Update now** re-syncs every configured source, and the panel shows each source's synced version and date.

## Fake internet

Everything the in-guest fake internet answers: the answer address or NXDOMAIN, per-domain DNS answers, which ports to answer, the default HTTP response and host/path rules, TLS behaviour (decrypt HTTPS, or log the server name and close or hold), per-port banners (with SMTP, FTP, POP3, IMAP, SSH and IRC presets), timeouts and log limits. **Save** checks the settings first.

![The Fake internet page](../../../assets/yemu/fakenet.png)

## Settings

Backend, default VM and snapshot, timeouts, Windows Defender in the guest, [what opens each file type](/docs/configuration/#opening-files-with-your-own-program), QEMU folder and acceleration, the network-isolation override, theme and accent colour, YARA rule sources (**Add source**, **Remove**) and app updates, the abuse.ch threat-intelligence lists and Auth-Key, and the online hash lookups. Also shows where data is stored, **Run checks** runs `yemu doctor`, and **About** shows the version and licences. In a narrow window the cards stack in one column.

## Shortcuts and themes

`Ctrl+O` opens a sample, `Ctrl+F` goes to the page's search box, and `Ctrl+1` to `Ctrl+6` switch pages. In History, `Enter` opens a report and `Del` deletes. The drop zone and the page list work from the keyboard too.

If you quit during an analysis, YEMU asks first, then powers the VM off before it closes. It also asks before it drops unsaved changes to a YARA rule.

The theme follows the system light or dark setting unless you set one in Settings, where you can also pick one of four accent colours: terracotta, deep teal, violet and cyan.

![The Analyze page in each accent colour, in light and dark](../../../assets/yemu/accents.png)
