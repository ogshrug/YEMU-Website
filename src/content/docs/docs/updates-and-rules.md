---
title: Updates and rules
description: Keep YEMU and its YARA rules up to date.
matches: "0.9.77"
---

## YARA rules

YEMU gets its rules from [YARA Forge](https://github.com/YARAHQ/yara-forge) by default. YARA Forge collects rules from about 40 repositories, including Florian Roth's signature-base, Elastic and ReversingLabs. It removes duplicates, tests them and publishes a new bundle every week.

| Package | Rules (Sept 2026) | Use it when |
|---|---|---|
| `core` (default) | ~5,100 | You want few false positives |
| `extended` | ~10,700 | You want more hits and can live with some false positives |
| `full` | everything | You're researching or hunting and don't mind noise |

You can use several sources at once. Each `[[rules.sources]]` entry is a YARA Forge package or any GitHub rule repository, and every analysis uses all of them. Add `ref` to stay on one release tag or commit. A rule that uses `include` to read another file is refused.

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

In the app, the same list is under **Settings → Updates**. Older configs with a single source under `[rules]` still work.

The app updates your rules in the background when a set is more than 7 days old. You can also do it yourself:

```bash
yemu sync-rules              # sync every configured source
yemu update rules            # sync if an update is due
yemu update rules --force    # sync now
yemu sync-rules --package extended                                        # one extra set, just this once
yemu sync-rules --repo https://github.com/<owner>/<repo> --branch main   # any GitHub rule repository
```

If one source fails, the others still update. The failed one keeps its old rules, and the command exits with 1.

A full sync removes sets that are no longer in your list, including ones you added with `--package` or `--repo`. It never touches your own rules, which live under **My rules** (the `rules/custom` folder).

On a server, run `yemu update rules` from cron or Task Scheduler.

## YEMU itself

The app checks GitHub for a new release when it starts, at most once a day. When there is one, an **Update to x.y.z** button appears in the sidebar. To turn the check off, go to **Settings → Updates** or set `[updates].check_on_startup = false`.

| How YEMU is installed | What happens |
|---|---|
| Windows installer | **Download and install** gets the new installer, checks it, closes YEMU and starts it. Your data is kept. |
| Portable zip | Downloads and checks the new zip, then opens its folder. Unzip it over your current copy. |
| pip / source | Shows the `pip install --upgrade` command for the new release. |
| Linux bundle | Links to the new tarball. Run `install.sh` again. |

Downloads are checked against the release's signed `SHA256SUMS.txt`, and an older release can't pass itself off as an update.

On the command line, `yemu update` tells you if there's something new and `yemu update app` downloads and checks it. Nothing is downloaded or installed until you ask. The check itself only contacts `api.github.com` and `github.com`.

## Suricata and Sigma rules

Both are optional, and YEMU gets them when you ask:

```bash
yemu update suricata    # ET Open, for a Suricata you installed yourself
yemu update sigma       # SigmaHQ's core rules, converted once
```

See [Network signatures](/docs/what-a-run-records/#network-signatures-suricata) and [Sigma rules](/docs/what-a-run-records/#sigma-rules).
