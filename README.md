# YEMU website

The website for [YEMU](https://github.com/ogshrug/YEMU), served from [yemu.armaanguha.com](https://yemu.armaanguha.com) with GitHub Pages. It's a static site built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).

## Build and preview

You need Node 22.12 or newer, and git.

```bash
npm ci
npm run fetch-yemu   # clones the YEMU repo into .yemu-repo (run it again to update)
npm run build        # writes dist/
npm run preview      # serves dist/ at http://localhost:4321
```

`npm run dev` serves the site with live reload. Search only works in a build.

## What comes from the YEMU repo

Every build reads a checkout of the YEMU repo: `.yemu-repo`, or the folder in `YEMU_REPO`.

- The changelog, the roadmap, and the safety and privacy page are generated from its `CHANGELOG.md`, `ROADMAP.md`, `README.md`, `docs/threat-model.md` and `SECURITY.md`. Change them there, not here.
- The logos and screenshots are copied from it.
- The latest version, download links and checksums come from GitHub's release API. If it can't be reached, the build goes on, shows no version, and links to the releases page. `YEMU_RELEASE_API` changes the address and `GITHUB_TOKEN` raises the rate limit; both are optional.

The docs in `src/content/docs/docs` are written by hand from YEMU's README and source. When YEMU changes, check them against it and update `matches` at the top of each page. A page whose `matches` is behind says so to the reader.

## Checks

```bash
npm run check:links                  # internal links, anchors, and nothing loaded from another host
npm run check:links -- --external    # also requests every outside link
npm run check:a11y                   # axe on every page, light and dark, desktop and phone width (needs Chrome)
npm run check                        # check:links and check:a11y
```

## Deploying

`.github/workflows/deploy.yml` builds, checks and deploys the site on every push to `main`. After a YEMU release, run the workflow by hand from the Actions tab to update the version, the downloads and the generated pages.

## Why Astro is pinned

Astro is pinned to 7.3.8 because it's the last version that runs on Node 22.14; 7.4.0 and newer need at least Node 22.22. The `overrides` in `package.json` hold back three packages for the same reason. With a newer Node, remove the overrides and the pin, and update Astro and Starlight together.

`node scripts/social-card.mjs` redraws `public/og.png`.
