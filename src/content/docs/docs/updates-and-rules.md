---
title: Updates and rules
description: Keep YEMU and its YARA rules up to date.
matches: "0.9.74"
---

## YARA rules

YEMU's default rule source is **[YARA Forge](https://github.com/YARAHQ/yara-forge)**. It's a curated, deduplicated and quality-tested bundle built from about 40 actively maintained rule repositories, including Florian Roth's signature-base, Elastic and ReversingLabs, and it's republished every week.

| Package | Rules (Sept 2026) | Use it when |
|---|---|---|
| `core` (default) | ~5,100 | You want high-confidence detections and few false positives |
| `extended` | ~10,700 | You'd rather see more hits and don't mind triaging a few false positives |
| `full` | everything | You're researching or hunting and noise is acceptable |

You can sync several sources at once. Each `[[rules.sources]]` entry is either a YARA Forge package or any GitHub rule repository, and each one lands in its own rule set; all of them are loaded for every analysis. A rule that uses `include` to read another file is refused. `ref` is optional and pins a release tag or commit.

```toml
[rules]
auto_update = true
update_interval_days = 7

[[rules.sources]]
source = "yara-forge"
package = "core"

[[rules.sources]]
source = "github-repo"
repo_url = "https://github.com/Neo23x0/signature-base"
branch = "master"
```

Older configs with a single `source`/`package`/`repo_url` under `[rules]` are read as one entry, and saving from Settings writes the new format. In the desktop app, **Settings → Updates** has the source list with **Add source** and **Remove**.

With `[rules].auto_update = true` (the default), the desktop app re-syncs in the background when any configured set has never been synced or is older than `update_interval_days` (7 by default). From the command line:

```bash
yemu sync-rules              # sync every configured source
yemu update rules            # sync if an update is due
yemu update rules --force    # sync now
yemu sync-rules --package extended                                        # one extra set, just this once
yemu sync-rules --repo https://github.com/<owner>/<repo> --branch main   # any GitHub rule repository
```

One failing source doesn't stop the others: its previous set stays in place, the failure is reported, and the command exits with 1. A full sync removes YEMU-managed sets that are no longer in `[rules].sources`, including one-off `--package`/`--repo` sets. Your own rules, in the **My rules** group or the `rules/custom` folder, are never touched.

To automate this on a server, schedule `yemu update rules` with cron or Task Scheduler.

## YEMU itself

The desktop app checks GitHub for a newer release when it starts, at most once a day. You can turn this off under **Settings → Updates** or with `[updates].check_on_startup = false`. When there's a new version, a **Update to x.y.z** button appears in the sidebar:

| How YEMU is installed | What happens |
|---|---|
| Windows installer | **Download and install** fetches the new installer, verifies it against the release's signed `SHA256SUMS.txt` (an older release can't pass as an update), closes YEMU and starts the installer. Your data is kept. |
| Portable zip | Downloads and verifies the new zip, then opens its folder. Unzip it over your current copy. |
| pip / source | Shows the `pip install --upgrade` command for the release wheel. |
| Linux bundle | Links to the new tarball. Re-run `install.sh`. |

On the command line, `yemu update` reports whether an app or rule update is available, and `yemu update app` downloads and verifies the new version. Nothing is downloaded or installed without you asking, and update checks contact only `api.github.com` and `github.com`.

## Suricata and Sigma rules

Both are optional and are fetched when you ask:

```bash
yemu update suricata    # ET Open, for a Suricata you installed yourself
yemu update sigma       # SigmaHQ's core rules, converted once
```

See [Network signatures](/docs/what-a-run-records/#network-signatures-suricata) and [Sigma rules](/docs/what-a-run-records/#sigma-rules).
