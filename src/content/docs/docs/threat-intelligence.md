---
title: Threat intelligence
description: Match analyses against abuse.ch lists on your own computer, and optional online hash lookups.
matches: "0.9.74"
---

YEMU downloads lists of known-bad indicators from [abuse.ch](https://abuse.ch) and checks every analysis against them **on your computer**: nothing from an analysis is sent anywhere (unless you turn on the [online hash lookups](/docs/threat-intelligence/#online-hash-lookups-virustotal-malwarebazaar)). It matches the addresses the sample connected to, everything the fake internet saw (DNS names, HTTP URLs, TLS server names, the addresses it was asked for), and the sample's own SHA-256. A match is listed under **Why this verdict**, for example "The sample connected to 50.16.16.211:443, a known QakBot indicator (botnet C2) (Feodo Tracker, last seen 2026-03-12)", and adds to the score.

| List | What it holds | Key |
|---|---|---|
| Feodo Tracker | Botnet command-and-control IPs (Emotet, QakBot, ...) | None |
| ThreatFox | IPs, domains, URLs and payload hashes linked to malware | Free abuse.ch Auth-Key |
| URLhaus | URLs serving malware (matched as whole URLs, never by host, since many sit on shared hosting) | Free abuse.ch Auth-Key |

Get a key at [auth.abuse.ch](https://auth.abuse.ch) and enter it under **Settings → Threat intelligence**, or set `[intel].auth_key` (or `YEMU_ABUSECH_KEY`). The lists update every 24 hours by default. abuse.ch only serves indicators from roughly the last six months, and a match means "on a list", not proof: check the report's details before acting on it.

```bash
yemu intel update                       # download the lists now
yemu intel status                       # what's downloaded, and when
yemu intel lookup 50.16.16.211 evil.example <sha256>   # check indicators by hand
```

## Online hash lookups (VirusTotal, MalwareBazaar)

**Off by default.** Turned on under **Settings → Online hash lookups** (or `[enrichment]`), YEMU sends the sample's SHA-256, and only that, to MalwareBazaar and/or VirusTotal while the sample runs. The file itself is never uploaded.

- MalwareBazaar uses the abuse.ch Auth-Key above. It only holds malware, so a hit counts as known malware.
- VirusTotal needs its own API key (`[enrichment].virustotal_key` or `YEMU_VIRUSTOTAL_KEY`). The sample counts as known malware once at least `virustotal_min_detections` engines flag it (5 by default); fewer are reported but not scored.

A hit scores like the sample's hash on an abuse.ch list (+70, or +15 for a validly signed sample) and is listed under **Why this verdict**, for example "The sample is known malware: trojan.mirai/gafgyt (51/70 engines) (VirusTotal, last seen 2026-12-10)". A miss ("VirusTotal has never seen the sample") is reported too. A lookup that fails (no network, refused key, used-up quota) is a warning in the log and never fails the analysis.
