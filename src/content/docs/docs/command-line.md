---
title: Command line
description: The yemu command for analyses, reports, VMs, updates and maintenance, with its exit codes.
matches: "0.9.74"
---

`yemu` runs analyses, manages VMs and exports reports from a terminal, on Linux and Windows. Interactive sessions need the [desktop app](/docs/desktop-app/). `yemu <command> --help` lists every option.

## Analyze

```bash
yemu analyze sample.bin                         # uses the [vm] defaults from the config
yemu analyze sample.bin --vm ubuntu-clean --snapshot clean-baseline --pcap
yemu analyze sample.bin --backend mock --json   # canned responses, result as JSON
yemu analyze a.exe b.exe c.exe --jobs 2         # two at a time (QEMU: the second runs on a clone)
yemu analyze slow.exe --wait 600                # let one sample run up to 10 minutes
yemu analyze invoice.exe --timezone Europe/Berlin --locale de-DE   # a German office PC for this run
yemu analyze dropper.exe --reboot               # Windows: restart once and watch what starts at logon
yemu analyze sample.exe --defender on --defender-scan on           # Windows: with Microsoft Defender active
yemu analyze sample.exe --internet tor          # the real internet for this run, through your Tor (or proxy, vpn)
yemu analyze sample.zip --member payload.exe    # one file from a zip or 7z
yemu analyze https://example.com/invoice        # fetch a URL and run what it delivers
```

See [Archives](/docs/archives/), [Analyze a URL](/docs/urls/), [Real internet for one run](/docs/real-internet/) and [Windows 11 guests](/docs/windows-guests/) for the options that belong to them.

### Exit codes

| Code | Meaning |
|---|---|
| 0 | Done; the verdict is `clean` or `suspicious` |
| 3 | Done; the verdict is `malicious` |
| 4 | The analysis `failed` or hit its `timeout`; the verdict is based on partial results |
| 1 or 2 | It couldn't start (bad sample, no backend, database error) |

## Reports and search

```bash
yemu reports                                  # recent analyses (--limit, --json)
yemu report 12                                # one analysis and its events, as JSON
yemu export 12 --format html|stix|misp|json|pdf [-o FILE | -o -]   # default: the reports folder
yemu delete 12 13 --yes                       # with their reports, captures, screenshots and dropped files
yemu similar 12 [--limit N] [--json]          # earlier analyses like this one
yemu search evil.example [--limit N] [--json] # every analysis with this domain, hash, IP, path, key, rule...
```

More in [Exports](/docs/exports/) and [Search and similar samples](/docs/search/).

## VMs

```bash
yemu vm create ubuntu-clean                   # build an analysis VM
yemu vm furnish ubuntu-clean                  # software presets and a lived-in look for an existing VM
yemu vm catalog                               # the distros `vm create` can build
yemu vm list                                  # VMs and snapshots
yemu vm start <name> [--console]
yemu vm stop <name>
yemu vm delete <name> --yes
```

`yemu vm create` takes `--distro`, `--ram` (MiB), `--cpus`, `--disk` (GiB), `--no-desktop`, `--presets` and `--plain`, and for Windows `--iso`, `--windows-version` and `--keep-bloat`. See [Prepare an analysis VM](/docs/prepare-a-vm/).

## Rules and updates

```bash
yemu update [check | rules [--force] | app | suricata | sigma]
yemu sync-rules [--package core|extended|full | --repo URL --branch BRANCH] [--ref TAG_OR_SHA]
yemu intel update | status | lookup <indicator>...   # abuse.ch lists, matched locally
```

See [Updates and rules](/docs/updates-and-rules/) and [Threat intelligence](/docs/threat-intelligence/).

## Host and maintenance

```bash
yemu gui                      # launch the desktop app
yemu doctor                   # check this host's dependencies
yemu paths                    # where YEMU stores data
yemu config [--init]          # show the effective settings, or write a commented config.toml
yemu cleanup                  # delete memory dumps older than [memory].cleanup_days (--older-than DAYS, --all)
yemu calibrate export <id> --expect clean | run [dir] [--search]   # the scoring corpus
yemu benchmark set.json [--out DIR] [--fresh | --rescore]          # detection rate on a labelled set of files
```

See [Calibration](/docs/scoring/#calibration) and [Detection benchmark](/docs/scoring/#detection-benchmark) for the last two.

## Parallel analyses

One VM can run more than one analysis at a time on the QEMU backend. The first run uses the VM itself, as before. While it's busy, a second run (from `yemu analyze --jobs N`, another `yemu analyze` or the desktop app) gets a throwaway clone, `<vm>.clone<n>`: a qcow2 overlay on a read-only export of the `clean-baseline` snapshot, on the restricted network, with its own ports and folder. It's deleted when the run ends. `[analysis].parallel` (1 to 16) caps how many runs of one VM go at once; `--jobs` raises it for that command.

The snapshot is exported once, the first time a clone needs it (about as big as the VM's disk), and again only after the snapshot is retaken. Each clone needs the VM's RAM. Clones don't show in `yemu vm list`, and deleting a VM deletes any a killed run left behind. libvirt runs one analysis per VM at a time.
