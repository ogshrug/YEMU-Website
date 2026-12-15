// Clones the public YEMU repo into .yemu-repo, or updates that clone to the latest main.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isDefaultRepo, yemuRepo } from './lib/yemu-repo.mjs';

const REMOTE = 'https://github.com/ogshrug/YEMU';
const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });

if (!isDefaultRepo) {
  console.error('YEMU_REPO is set, so that checkout is yours to update. Unset it to use .yemu-repo.');
  process.exit(1);
}
if (existsSync(join(yemuRepo, '.git'))) {
  git('-C', yemuRepo, 'fetch', '--depth', '1', 'origin', 'main');
  git('-C', yemuRepo, 'checkout', '--quiet', '--detach', 'FETCH_HEAD');
} else {
  git('clone', '--depth', '1', REMOTE, yemuRepo);
}
