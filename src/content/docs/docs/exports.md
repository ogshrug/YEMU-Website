---
title: Exports
description: Export an analysis as HTML, PDF, JSON, STIX 2.1 or MISP.
matches: "0.9.78"
---

Use the **Export** button on a report, or the command line:

```bash
yemu export 12                          # HTML, to the reports folder
yemu export 12 --format stix            # html, stix, misp, json or pdf
yemu export 12 --format misp -o event.json
yemu export 12 --format json -o -       # print it
```

The HTML export is one file. It has no scripts and loads nothing from the internet, so you can attach it to a ticket.

The STIX 2.1 export has the sample, the result and times, everything the sample touched, and a note with the reasons for the verdict. If the verdict isn't clean, it also has indicators for the addresses, names and URLs the sample used, and for the hashes of the sample and the programs it dropped. Export the same analysis twice and you get the same IDs. The output passes the OASIS `stix2-validator --strict`.

The MISP export is an unpublished event that only your organisation can see. Import it with *Add event from JSON* or through the API. It has the sample, the network addresses, dropped programs, YARA rules and the reasons. `to_ids` is set when the verdict isn't clean.

## What becomes an indicator

Something becomes an indicator only if the sample's own processes used it. Traffic that YEMU saw only in the packet capture is left out, since it can come from the guest's operating system. The fake internet's addresses are left out because they aren't real.

On Windows the fake internet can't always tell which process asked for a name. Those names count when they appear in the sample's command lines. URLs and IPs that are only written in the file are included, but never marked for detection.
