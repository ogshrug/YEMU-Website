---
title: Search and similar samples
description: Find a hash, domain, path or rule in every analysis, and earlier analyses like this one.
matches: "0.9.61"
---

`yemu search <query>`, or Enter in the History page's search box, finds every analysis on this machine that holds a value:

| Query | Matched as |
|---|---|
| an MD5, SHA-1 or SHA-256 | the sample, the archive it came in, a dropped file or a memory dump, exactly |
| a domain (`evil.example`) | the domain, its subdomains, and URLs on it |
| an IP address | an address contacted or embedded in the file, and URLs on it |
| an ATT&CK ID (`T1547`) | the technique and its sub-techniques, as seen in the run (not capa's possible ones) |
| anything else | a piece of any value: file paths, registry keys, command lines, URLs, file and process names, YARA, Sigma and Suricata rule names |

A prefix picks the kind: `hash:`, `filename:`, `domain:`, `ip:`, `url:`, `path:`, `registry:`, `cmdline:`, `attack:`, `yara:` or `signature:` (for example `registry:CurrentVersion\Run` or `yara:UPX`). Each analysis's values go into the database's `search_terms` table when it's saved; analyses from older versions are indexed the first time you search. Unlike the Similar tab, nothing is left out: the guest OS's own traffic is searchable too.

## Similar samples

Each report has a **Similar** tab (and `yemu similar <id>` on the command line) with the earlier analyses that look like this one, closest first, and why:

- **TLSH**, a fuzzy hash of the file (shown on the Static tab, in the same `T1...` form VirusTotal and MalwareBazaar show). A distance up to 30 means very close, up to 100 related. The same file run before is listed as such.
- **What they share:** YARA rules, domains, URLs and IP addresses contacted, indicators embedded in the file, the set of imported functions, and dropped files (by SHA-256).
- The guest OS's own traffic doesn't count: PCAP-only indicators, the distros' and Windows' update and time servers, and any value that most of your analyses have.

TLSH is computed in Python, about a second per MB (files over 32 MB get none), or by the `py-tlsh` module when it's installed (`pip install py-tlsh`, which needs a C++ compiler). Analyses from before this version are indexed the first time a report is compared with them; they have no TLSH, so they match on shared features only.
