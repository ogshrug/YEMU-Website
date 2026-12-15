// Checks the built site in dist/: every internal link and anchor exists, no id is used twice on a page, and no
// page or stylesheet loads anything from another host. With --external it also requests every outside link.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { parse } from 'node-html-parser';
import { siteRoot } from './lib/yemu-repo.mjs';

const dist = resolve(siteRoot, 'dist');
const SITE = 'https://yemu.armaanguha.com';
// "Edit on GitHub" links into the site's own repo only work once the files are pushed there
const NOT_YET = /^https:\/\/github\.com\/ogshrug\/YEMU-Website\//;

if (!existsSync(dist)) {
  console.error('No dist/ folder. Run "npm run build" first.');
  process.exit(1);
}
const files = readdirSync(dist, { recursive: true }).map(String);
const pages = new Map();
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const url = '/' + file.split(sep).join('/').replace(/(^|\/)index\.html$/, '$1');
  const html = parse(readFileSync(join(dist, file), 'utf8'), { comment: false });
  pages.set(url, { html, ids: html.querySelectorAll('[id]').map((el) => el.getAttribute('id')) });
}

const problems = [];
const external = new Map();
let internal = 0;

const isFile = (path) => {
  const file = join(dist, decodeURIComponent(path));
  return existsSync(file) && statSync(file).isFile();
};

for (const [page, { html, ids }] of pages) {
  const fail = (text) => problems.push(`${page}: ${text}`);
  for (const id of new Set(ids)) if (ids.filter((other) => other === id).length > 1) fail(`id "${id}" is used twice`);

  for (const link of html.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    if (/^(mailto|tel):/.test(href)) continue;
    const url = new URL(href, SITE + page);
    if (url.origin !== SITE) {
      external.set(url.href, page);
      continue;
    }
    internal += 1;
    const target = pages.get(url.pathname);
    if (!target) {
      if (!isFile(url.pathname)) fail(`broken link ${href}`);
    } else if (url.hash && !target.ids.includes(decodeURIComponent(url.hash.slice(1)))) {
      fail(`missing anchor ${href}`);
    }
  }

  // everything a browser fetches by itself
  const loaded = [];
  for (const el of html.querySelectorAll('[src], [srcset], [poster], [data]')) {
    if (el.getAttribute('src')) loaded.push(el.getAttribute('src'));
    if (el.getAttribute('poster')) loaded.push(el.getAttribute('poster'));
    if (el.rawTagName === 'object' && el.getAttribute('data')) loaded.push(el.getAttribute('data'));
    for (const part of (el.getAttribute('srcset') ?? '').split(', ')) if (part) loaded.push(part.trim().split(' ')[0]);
  }
  for (const el of html.querySelectorAll('link[href]')) {
    if (/stylesheet|icon|preload|prefetch|preconnect|manifest/.test(el.getAttribute('rel') ?? '')) loaded.push(el.getAttribute('href'));
  }
  for (const source of loaded) {
    if (source.startsWith('data:')) continue;
    const url = new URL(source, SITE + page);
    if (url.origin !== SITE) fail(`loads ${source} from another host`);
    else if (!isFile(url.pathname)) fail(`missing file ${source}`);
  }
  for (const form of html.querySelectorAll('form[action]')) {
    if (new URL(form.getAttribute('action'), SITE).origin !== SITE) fail('a form posts to another host');
  }
  for (const style of html.querySelectorAll('style')) checkCss(style.text, page);
}

function checkCss(css, name) {
  for (const [, url] of css.matchAll(/(?:url\(|@import\s+)\s*["']?([^"')\s;]+)/g)) {
    if (/^(https?:)?\/\//.test(url)) problems.push(`${name}: CSS loads ${url} from another host`);
  }
}
for (const file of files.filter((f) => f.endsWith('.css'))) checkCss(readFileSync(join(dist, file), 'utf8'), file);

console.log(`${pages.size} pages, ${internal} internal links, ${external.size} different outside links.`);

if (process.argv.includes('--external')) {
  const queue = [...new Set([...external.keys()].map((url) => url.split('#')[0]))].filter((url) => !NOT_YET.test(url));
  console.log(`Requesting ${queue.length} outside links...`);
  const worker = async () => {
    for (let url = queue.pop(); url; url = queue.pop()) {
      try {
        const options = { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (link check)' } };
        let response = await fetch(url, { ...options, method: 'HEAD', signal: AbortSignal.timeout(20000) });
        if (!response.ok) response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
        await response.body?.cancel();
        if (!response.ok) problems.push(`outside link ${url}: HTTP ${response.status}`);
      } catch (error) {
        problems.push(`outside link ${url}: ${error.cause?.code ?? error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

if (problems.length) {
  console.error(`${problems.length} problems:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('No problems found.');
