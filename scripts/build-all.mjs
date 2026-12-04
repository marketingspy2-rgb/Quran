// Builds every live edition: Arabic into dist/, English into dist/en, and each other language of
// i18n/langs.json that has stories (content-<lang>/stories) into dist/<lang>. A language with no stories yet is
// skipped (and must stay out of dist: deploy-app.mjs removes from the live app every file that is not in dist).
// Usage: node scripts/build-all.mjs [--strict]
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { liveLangs } from './build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extra = process.argv.slice(2);
const langs = liveLangs(root);
console.log(`editions: ${langs.join(', ')}`);
for (const l of langs) execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs'), ...(l === 'ar' ? [] : ['--lang', l]), ...extra], { stdio: 'inherit', cwd: root });
