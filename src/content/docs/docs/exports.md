---
title: Exports
description: Export an analysis as HTML, PDF, JSON, STIX 2.1 or MISP.
matches: "0.9.62"
---

Export an analysis from the report page in the desktop app, or from the command line:

```bash
yemu export 12                          # HTML, to the reports folder
yemu export 12 --format stix            # html, stix, misp, json or pdf
yemu export 12 --format misp -o event.json
yemu export 12 --format json -o -       # print it
```

- **HTML**: one file with no scripts and nothing loaded from elsewhere (a strict Content-Security-Policy), safe to attach to a ticket.
- **STIX 2.1**: a bundle with the sample (`file`), a `malware-analysis` (result, times, everything it touched), a `note` with the reasons, and, when the verdict isn't clean, `indicator`s for the addresses, names and URLs the sample used and the hashes of the sample and its dropped programs. Exporting the same analysis twice gives the same ids. It passes the OASIS `stix2-validator --strict`.
- **MISP**: an unpublished, organisation-only event (import it with *Add event from JSON* or the API): a `file` object for the sample, network attributes with `to_ids` set when the verdict isn't clean, dropped programs, YARA rules and the reasons.

## What becomes an indicator

Only what the sample's own processes used becomes an indicator: PCAP-only traffic can be the guest OS's, and the fake internet's addresses aren't real. A fake-internet name with no process (Windows) counts when the sample's command lines contain it. URLs and IPs only written in the file are included but never marked for detection.
