---
title: Threat intelligence
description: Match analyses against abuse.ch lists on your own computer, and optional online hash lookups.
matches: "0.9.78"
---

YEMU downloads lists of known-bad addresses and files from [abuse.ch](https://abuse.ch) and checks every analysis against them. The checking happens on your computer, so nothing about your sample is sent anywhere.

It looks up the addresses the sample connected to, everything the fake internet was asked for, and the sample's SHA-256. A match adds to the score and shows up under **Why this verdict**, for example "The sample connected to 50.16.16.211:443, a known QakBot indicator (botnet C2) (Feodo Tracker, last seen 2026-03-12)".

| List | What it holds | Key |
|---|---|---|
| Feodo Tracker | Botnet command-and-control IPs (Emotet, QakBot, ...) | None |
| ThreatFox | IPs, domains, URLs and payload hashes linked to malware | Free abuse.ch Auth-Key |
| URLhaus | URLs serving malware. Only whole URLs match, because many are on shared hosting | Free abuse.ch Auth-Key |

You can get a free key at [auth.abuse.ch](https://auth.abuse.ch). Enter it under **Settings → Threat intelligence**, or set `[intel].auth_key` or `YEMU_ABUSECH_KEY`.

The lists update every 24 hours unless you change that. abuse.ch only covers roughly the last six months. A match tells you something is on a list, which isn't proof, so check the details in the report before you act on it.

```bash
yemu intel update                       # download the lists now
yemu intel status                       # what's downloaded, and when
yemu intel lookup 50.16.16.211 evil.example <sha256>   # check indicators by hand
```

## Online hash lookups (VirusTotal, MalwareBazaar)

These are off by default. If you turn them on under **Settings → Online hash lookups** (or `[enrichment]`), YEMU sends the sample's SHA-256 to MalwareBazaar, VirusTotal or both while the sample runs. It never uploads the file.

MalwareBazaar uses the same abuse.ch key. Everything on it is malware, so any hit counts.

VirusTotal needs its own API key, in `[enrichment].virustotal_key` or `YEMU_VIRUSTOTAL_KEY`. The sample counts as known malware once 5 engines flag it, which you can change with `virustotal_min_detections`. With fewer than that, the report mentions it but the score doesn't change.

A hit adds 70 points, or 15 if the sample is validly signed, the same as a hash on an abuse.ch list. The report also tells you when a service has never seen the file. If a lookup fails, you get a warning in the log and the analysis carries on.
