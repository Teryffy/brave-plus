/**
 * Packs dist/ into release/brave-plus-<version>.zip for the Chrome Web Store.
 * Uses the system `zip` (macOS/Linux) or PowerShell's Compress-Archive (Windows).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(resolve(root, 'dist/manifest.json'), 'utf8'));
const releaseDir = resolve(root, 'release');
const target = resolve(releaseDir, `brave-plus-${version}.zip`);

mkdirSync(releaseDir, { recursive: true });
rmSync(target, { force: true });

if (process.platform === 'win32') {
  execFileSync('powershell', [
    '-NoProfile',
    '-Command',
    `Compress-Archive -Path "${resolve(root, 'dist')}\\*" -DestinationPath "${target}"`,
  ]);
} else {
  execFileSync('zip', ['-r', '-q', '-X', target, '.'], { cwd: resolve(root, 'dist') });
}
console.log(`📦 ${target}`);
