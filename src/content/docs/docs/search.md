---
title: Search and similar samples
description: Find a hash, domain, path or rule in every analysis, and earlier analyses like this one.
matches: "0.9.76"
---

`yemu search <query>` looks through every analysis on your computer. In the app, type in the History page's search box and press Enter.

| Query | Matched as |
|---|---|
| an MD5, SHA-1 or SHA-256 | the sample, the archive it came in, a dropped file or a memory dump, exactly |
| a domain (`evil.example`) | the domain, its subdomains, and URLs on it |
| an IP address | an address contacted or embedded in the file, and URLs on it |
| an ATT&CK ID (`T1547`) | the technique and its sub-techniques, as seen in the run (not capa's possible ones) |
| anything else | part of any value: file paths, registry keys, command lines, URLs, file and process names, and YARA, Sigma and Suricata rule names |

To search one kind of value only, put its name in front: `hash:`, `filename:`, `domain:`, `ip:`, `url:`, `path:`, `registry:`, `cmdline:`, `attack:`, `yara:` or `signature:`. For example, `registry:CurrentVersion\Run` or `yara:UPX`.

Search covers the guest's own traffic too, so some hits may have nothing to do with the sample. The first search after an update can take longer, while YEMU indexes analyses from older versions.

## Similar samples

The **Similar** tab of a report lists earlier analyses that look like this one, closest first, and says what they have in common. `yemu similar <id>` does the same.

YEMU compares two things. The first is TLSH, a fuzzy hash of the file. A distance up to 30 is very close, and up to 100 is related. It's shown on the Static tab in the `T1...` form that VirusTotal and MalwareBazaar use.

The second is what the analyses share: YARA rules, the domains, URLs and IPs they contacted, addresses embedded in the file, imported functions and dropped files. Things the guest does by itself don't count here, like talking to update and time servers. Neither does anything that most of your analyses have.

TLSH takes about a second per MB, and files over 32 MB don't get one. If you install `py-tlsh` (it needs a C++ compiler), YEMU uses that and it's faster. Analyses from versions without TLSH can still match on what they share.
