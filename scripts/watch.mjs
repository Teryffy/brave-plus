/**
 * Rebuilds all three bundles on file changes. Reload the extension in
 * chrome://extensions after each rebuild (content scripts need a page reload).
 *
 *   npm run watch
 */
import { build } from 'vite';

const modes = ['pages', 'background', 'content'];

for (const mode of modes) {
  await build({ mode, build: { watch: {}, emptyOutDir: false } });
  console.log(`👀 watching ${mode}`);
}
