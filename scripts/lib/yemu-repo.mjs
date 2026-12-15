import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const defaultPath = join(siteRoot, '.yemu-repo');

// YEMU_REPO points the build at another checkout of ogshrug/YEMU. It is only ever read.
export const yemuRepo = process.env.YEMU_REPO ? resolve(siteRoot, process.env.YEMU_REPO) : defaultPath;
export const isDefaultRepo = yemuRepo === defaultPath;

export function requireYemuRepo() {
  if (existsSync(join(yemuRepo, 'yemu', '__init__.py')) && existsSync(join(yemuRepo, 'CHANGELOG.md'))) return yemuRepo;
  console.error(
    `No YEMU checkout at ${yemuRepo}.\n` +
      'Run "npm run fetch-yemu" to clone the public repo there, or set YEMU_REPO to an existing checkout.',
  );
  process.exit(1);
}
