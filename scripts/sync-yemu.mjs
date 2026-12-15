// Runs before every build. Reads the YEMU checkout and the GitHub release, and writes the files the pages are
// made from. Everything it writes is git-ignored, so nothing here can go stale in the site's own repo.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { REPO_URL, rewriteLinks } from './lib/links.mjs';
import { requireYemuRepo, siteRoot } from './lib/yemu-repo.mjs';

const repo = requireYemuRepo();
const read = (path) => readFileSync(join(repo, path), 'utf8').replace(/\r\n/g, '\n');
const write = (path, text) => {
  const out = join(siteRoot, path);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, text);
};
const copy = (from, to) => {
  const out = join(siteRoot, to);
  mkdirSync(dirname(out), { recursive: true });
  copyFileSync(join(repo, from), out);
};

// --- version ---------------------------------------------------------------------------------
const version = read('yemu/__init__.py').match(/__version__\s*=\s*"([^"]+)"/)?.[1];
if (!version) throw new Error('No __version__ in yemu/__init__.py');
let commit = null;
try {
  commit = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: 'pipe' }).trim();
} catch {
  // a plain copy of the repo has no commit to name
}

// --- latest release --------------------------------------------------------------------------
const API = process.env.YEMU_RELEASE_API ?? 'https://api.github.com/repos/ogshrug/YEMU/releases/latest';

async function latestRelease() {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'yemu-website-build' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(API, { headers, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  const tag = String(data.tag_name ?? '');
  if (!/^v\d+\.\d+\.\d+/.test(tag)) throw new Error(`unexpected tag "${tag}"`);
  const asset = (pattern) => {
    const found = data.assets?.find((a) => pattern.test(a.name));
    if (!found) return null;
    if (!found.browser_download_url.startsWith(`${REPO_URL}/releases/download/`)) {
      throw new Error(`unexpected download address for ${found.name}`);
    }
    return {
      name: found.name,
      url: found.browser_download_url,
      size: found.size,
      sha256: /^sha256:[0-9a-f]{64}$/.test(found.digest ?? '') ? found.digest.slice(7) : null,
    };
  };
  return {
    version: tag.slice(1),
    date: String(data.published_at).slice(0, 10),
    url: `${REPO_URL}/releases/tag/${tag}`,
    assets: {
      windowsInstaller: asset(/-windows-x64-setup\.exe$/),
      windowsZip: asset(/-windows-x64\.zip$/),
      linuxBundle: asset(/-linux-x86_64\.tar\.gz$/),
      wheel: asset(/\.whl$/),
      checksums: asset(/^SHA256SUMS\.txt$/),
      signature: asset(/^SHA256SUMS\.txt\.sig$/),
    },
  };
}

// Without the API there is no version to show: the pages then link to the releases page instead.
let release = null;
try {
  release = await latestRelease();
} catch (error) {
  console.warn(`WARNING: latest release not read (${error.message}). Download links will go to the releases page.`);
}

write('src/generated/yemu.json', JSON.stringify({ version, commit, release }, null, 2) + '\n');

// --- brand files and screenshots -------------------------------------------------------------
rmSync(join(siteRoot, 'src/assets/yemu'), { recursive: true, force: true });
copy('docs/brand/yemu-logo-horizontal-ink.svg', 'src/assets/yemu/logo-ink.svg');
copy('docs/brand/yemu-logo-horizontal-sand.svg', 'src/assets/yemu/logo-sand.svg');
for (const name of ['report', 'analyze-light', 'analyze-dark', 'accents', 'fakenet', 'screenshots', 'vms']) {
  copy(`docs/screenshots/${name}.png`, `src/assets/yemu/${name}.png`);
}
copy('yemu/gui/assets/fonts/LICENSE-Inter-OFL.txt', 'public/licenses/LICENSE-Inter-OFL.txt');
copy('yemu/gui/assets/fonts/LICENSE-JetBrainsMono-OFL.txt', 'public/licenses/LICENSE-JetBrainsMono-OFL.txt');

// --- pages made from the repo's documents ----------------------------------------------------
const frontmatter = (fields) =>
  `---\n${Object.entries(fields)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
    .join('\n')}\n---\n\n`;
const editUrl = (file) => `${REPO_URL}/edit/main/${file}`;
const body = (markdown) => markdown.replace(/^# .*\n+/, '');

// Changelog: "#v0.9.57" links to a release, whatever its date
const changelog = rewriteLinks(body(read('CHANGELOG.md')), 'CHANGELOG.md').replace(
  /^## (\d+\.\d+\.\d+)\b.*$/gm,
  (heading, v) => `<a id="v${v}" class="release-anchor"></a>\n\n${heading}`,
);
write(
  'src/content/docs/changelog.md',
  frontmatter({
    title: 'Changelog',
    description: 'What changed in each YEMU release, newest first.',
    editUrl: editUrl('CHANGELOG.md'),
    pulledFrom: 'CHANGELOG.md',
    tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 },
  }) + changelog,
);

// Roadmap: checkboxes become words, and the open items are listed first
const roadmapItems = [...read('ROADMAP.md').matchAll(/^- \[([ x])\] \*\*(.+?)\*\*/gm)];
const open = roadmapItems.filter(([, mark]) => mark === ' ').map(([, , title]) => title.replace(/[.:]$/, ''));
const done = roadmapItems.length - open.length;
const roadmap = rewriteLinks(body(read('ROADMAP.md')), 'ROADMAP.md')
  .replace(/^(\s*)- \[x\] /gm, '$1- <span class="state state-done">Done</span> ')
  .replace(/^(\s*)- \[ \] /gm, '$1- <span class="state state-open">Open</span> ');
write(
  'src/content/docs/roadmap.md',
  frontmatter({
    title: 'Roadmap',
    description: 'Planned work on YEMU: what is done and what is still open.',
    editUrl: editUrl('ROADMAP.md'),
    pulledFrom: 'ROADMAP.md',
  }) +
    `**${done} of ${roadmapItems.length} items are done.** Still open:\n\n` +
    `${open.map((title) => `- ${title}`).join('\n')}\n\n${roadmap}`,
);

// Safety and privacy: README sections, the threat model and the security policy on one page
const readme = read('README.md');
function section(markdown, heading) {
  const start = markdown.indexOf(`\n## ${heading}\n`);
  if (start < 0) throw new Error(`README.md has no "## ${heading}" section`);
  const from = start + heading.length + 5;
  const end = markdown.indexOf('\n## ', from);
  return markdown.slice(from, end < 0 ? undefined : end).trim();
}
/** Moves every heading outside code one level down. */
function demote(markdown) {
  let fence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (line.startsWith('```')) fence = !fence;
      return !fence && /^#{1,5} /.test(line) ? `#${line}` : line;
    })
    .join('\n');
}
// The README says an exposed VM only logs a warning. The code (orchestrator.py) and the threat model say the run
// aborts. Once the README is corrected this replacement matches nothing and can go.
const safety = section(readme, 'Safety').replace(
  'If any interface can reach the host LAN or the internet, it logs a `CRITICAL` warning.',
  'If any interface can reach the host LAN or the internet, **the run aborts before the sample executes**.',
);
const source = (file) => `*From [${file}](${REPO_URL}/blob/main/${file}) in the YEMU repo.*`;
write(
  'src/content/docs/security.md',
  frontmatter({
    title: 'Safety and privacy',
    description:
      'How to run YEMU safely, what it connects to and how to turn that off, its threat model, and how to report a vulnerability.',
    editUrl: editUrl('docs/threat-model.md'),
    pulledFrom: 'README.md, docs/threat-model.md and SECURITY.md',
    warning: true,
  }) +
    [
      `## Safety\n\n${source('README.md')}\n\n${rewriteLinks(safety, 'README.md')}`,
      `## Privacy\n\n${source('README.md')}\n\n${rewriteLinks(section(readme, 'Privacy'), 'README.md')}`,
      `## Threat model\n\n${source('docs/threat-model.md')}\n\n${rewriteLinks(demote(body(read('docs/threat-model.md'))), 'docs/threat-model.md')}`,
      `## Report a vulnerability\n\n${source('SECURITY.md')}\n\n${rewriteLinks(
        demote(body(read('SECURITY.md')).replace(/^## Reporting a vulnerability\n+/, '')),
        'SECURITY.md',
      )}`,
    ].join('\n\n') +
    '\n',
);

console.log(
  `YEMU ${version}${commit ? ` (${commit.slice(0, 7)})` : ''} read from ${repo}; latest release: ${release?.version ?? 'unknown'}`,
);
