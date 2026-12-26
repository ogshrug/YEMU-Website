---
title: Desktop app
description: The pages of the YEMU desktop app, its shortcuts and its themes.
matches: "0.9.78"
---

```bash
yemu gui              # or the yemu-gui launcher
```

The app looks and works the same on Windows and Linux.

![The Analyze page after a run on an Ubuntu guest, light theme: the sample and VM on the left, the finished stages, the score and the log on the right](../../../assets/yemu/analyze-light.png)

## Analyze

Drag a file onto the drop zone, or click it to browse. If it's a zip or 7z, you pick the file inside to run ([Archives](/docs/archives/)). You can also paste a link and press **Fetch** ([Analyze a URL](/docs/urls/)).

Samples can be up to 1 GB. For a bigger one, press **Freesize** and then pick the file: the limit is skipped until you press it again. To change the limit itself, use **Largest sample** in Settings. On the command line it's `yemu analyze --freesize`.

Then choose the VM and how long the sample may run. Turn on PCAP if you want the network traffic saved, or an [interactive session](/docs/interactive-sessions/) if you want to use the VM yourself.

During the run you see which step YEMU is on. Two buttons end it early:

- **Close and report** (orange) stops the sample now, then scores what was recorded.
- **Stop and kill** (red) switches the VM off and throws the run away. You don't get a report.

**Live analysis** fills up while the sample runs, with its processes, connections, file and registry changes, detections and the score so far. File reads are hidden unless you tick **Show reads**. The score can still change at the end, when capa, memory forensics and any lookups are added.

You can't change the sample or the VM until the run is over.

## History

This is the list of every analysis. You can search it by file name or ID, or filter it by verdict. Press Enter in the search box to look inside every analysis as well, and a **Found** column shows what matched ([Search](/docs/search/)).

Double-click a row or press Enter to open the report. **Delete** removes the analyses you selected, along with their reports, captures, screenshots and dropped files.

## Report

At the top are the score, the verdict and the file's hashes. Below that, **Why this verdict** lists everything that added to the score.

The tabs:

| Tab | What it shows |
|---|---|
| **Overview** | **Why this verdict**, and the process tree: the sample's processes and what each one started |
| **Graph** | Processes, the files they dropped and the hosts they reached, joined by arrows. Click one to see its events |
| **YARA** | Matches, with the matched strings |
| **ATT&CK** | MITRE ATT&CK techniques by tactic. What the sample did is kept apart from what capa says its code could do |
| **Static** | The file's type, architecture, entropy, sections, imports, packer, appended data, signature block and embedded indicators |
| **Capabilities** | What capa found in the code, mapped to MITRE ATT&CK |
| **Behaviour** | A timeline of files, processes, network and, for Windows samples, registry. You can filter it |
| **Files** | What the sample and the disk diff changed |
| **Network** | Network IOCs |
| **Similar** | Earlier analyses that look like this one |
| **Screenshots** | The guest's screen while the sample ran |
| **Raw JSON** | The whole record |

You may also see **Interaction**, **Memory**, **Config**, **Alerts** and **Sigma**, when there's something to show. [What a run records](/docs/what-a-run-records/) explains them.

You can export a report as PDF, JSON, HTML, STIX 2.1 or a MISP event.

## VMs

Your VMs, with their state and snapshots. You can create one here and watch it being built, or start, stop and delete the ones you have. **Console** opens a VM's screen.

The page also warns you when a Windows VM's [90-day evaluation](/docs/windows-guests/#when-the-evaluation-expires) is about to run out.

![The VMs page](../../../assets/yemu/vms.png)

## YARA rules

The built-in rules, the rule sets you sync and your own rules, in an editor. **Validate** checks that a rule compiles, and so does saving it.

You can only edit your own rules. Built-in ones are part of YEMU, and synced ones are replaced at every update. **Update now** syncs all your sources.

## Fake internet

Here you decide what the sample gets when it goes online: DNS answers, web pages, which ports reply and what they say. You can answer HTTPS with decryption, or just log the server's name. There are ready-made greetings for SMTP, FTP, POP3, IMAP, SSH and IRC. **Save** checks your settings first.

![The Fake internet page](../../../assets/yemu/fakenet.png)

## Settings

Most of what's in the [configuration](/docs/configuration/), without editing a file. That includes the default VM, time limits, Microsoft Defender, [what opens each file type](/docs/configuration/#opening-files-with-your-own-program), the theme, rule sources, updates, threat intelligence and online hash lookups.

It also shows where your data is stored. **Run checks** does the same as `yemu doctor`, and **About** has the version and licences.

## Shortcuts and themes

| Key | What it does |
|---|---|
| `Ctrl+O` | Opens a sample |
| `Ctrl+F` | Goes to the page's search box |
| `Ctrl+1` to `Ctrl+6` | Switches pages |
| `Enter` in History | Opens the report |
| `Del` in History | Deletes the selected analyses |

The drop zone and the page list work from the keyboard too.

If you quit during an analysis, YEMU asks first and then switches the VM off before it closes. It also asks before you lose changes to a YARA rule.

The theme follows your system unless you pick one in Settings. There are four accent colours: terracotta, deep teal, violet and cyan.

![The Analyze page in each accent colour, in light and dark](../../../assets/yemu/accents.png)
