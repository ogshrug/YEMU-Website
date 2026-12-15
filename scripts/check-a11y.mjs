// Opens every built page in a local Chrome, in both themes and at two widths, and fails on axe violations,
// sideways scrolling, script errors, or a request to another host.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { serve } from './lib/serve.mjs';
import { siteRoot } from './lib/yemu-repo.mjs';

const dist = resolve(siteRoot, 'dist');
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const sitemap = readFileSync(resolve(dist, 'sitemap-0.xml'), 'utf8');
const pages = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname);

const server = await serve(dist);
const browser = await chromium.launch({ channel: 'chrome' });
const problems = new Set();
let runs = 0;
try {
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ colorScheme: theme, viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      for (const path of pages) {
        const where = `${path} (${theme}, ${width}px)`;
        const page = await context.newPage();
        page.on('request', (request) => {
          const url = new URL(request.url());
          if (/^https?:$/.test(url.protocol) && url.origin !== server.url) problems.add(`${where}: requested ${url.href}`);
        });
        page.on('pageerror', (error) => problems.add(`${where}: script error: ${error.message}`));
        await page.goto(server.url + path, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) problems.add(`${where}: ${overflow}px wider than the screen`);
        await page.evaluate(axe);
        const result = await page.evaluate(() =>
          window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }),
        );
        for (const { id, impact, help, nodes } of result.violations) {
          problems.add(`${where}: ${impact} ${id}: ${help} (${nodes.length}x, first: ${nodes[0].target.join(' ')})`);
        }
        runs += 1;
        await page.close();
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`${pages.length} pages, ${runs} runs.`);
if (problems.size) {
  console.error(`${problems.size} problems:\n${[...problems].map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('No problems found.');
