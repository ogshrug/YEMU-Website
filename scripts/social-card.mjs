// Draws public/og.png, the picture shown when a link to the site is shared. Run it by hand after a brand change:
//   node scripts/social-card.mjs      (needs Chrome, and "npm run sync" first for the logo)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { siteRoot } from './lib/yemu-repo.mjs';

const base64 = (path) => readFileSync(join(siteRoot, path)).toString('base64');
const overpass = base64('node_modules/@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2');
const logo = readFileSync(join(siteRoot, 'src/assets/yemu/logo-ink.svg'), 'utf8');

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<!doctype html><style>
  @font-face { font-family: Overpass; font-weight: 100 900; src: url(data:font/woff2;base64,${overpass}); }
  body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 72px 80px; background: #ffb020;
         color: #121212; font-family: Overpass; display: flex; flex-direction: column; justify-content: space-between; }
  svg { height: 190px; width: auto; align-self: flex-start; margin-left: -14px; }
  h1 { margin: 0 0 22px; font-size: 76px; line-height: 1.02; letter-spacing: -0.025em; font-weight: 800; }
  p { margin: 0; font-size: 30px; }
</style>${logo}<div><h1>Run suspicious files in a throwaway VM.</h1><p>yemu.armaanguha.com</p></div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(siteRoot, 'public/og.png') });
await browser.close();
