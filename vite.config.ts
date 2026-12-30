import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type UserConfig } from 'vite';

/**
 * Brave+ is built in three passes (see `npm run build:bundle`):
 *
 *   --mode pages       Options page (React), offscreen document (OCR), Lens uploader.
 *   --mode background  Service worker as a single ES module.
 *   --mode content     Content script as a single classic IIFE
 *                      (MV3 content scripts cannot be ES modules).
 */
const rootDir = import.meta.dirname;
const srcDir = resolve(rootDir, 'src');
const outDir = resolve(rootDir, 'dist');

/** Ships Tesseract's worker and WASM cores locally — MV3 forbids remote code. */
function tesseractAssets(): Plugin {
  const files: [from: string, to: string][] = [
    ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
    ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'core/tesseract-core-lstm.wasm.js'],
    ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'core/tesseract-core-simd-lstm.wasm.js'],
    [
      'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
      'core/tesseract-core-relaxedsimd-lstm.wasm.js',
    ],
  ];
  return {
    name: 'brave-plus:tesseract-assets',
    apply: 'build',
    async writeBundle() {
      const target = resolve(outDir, 'vendor/tesseract');
      await mkdir(resolve(target, 'core'), { recursive: true });
      await Promise.all(
        files.map(([from, to]) =>
          copyFile(resolve(rootDir, 'node_modules', from), resolve(target, to)),
        ),
      );
    },
  };
}

const common = {
  resolve: { alias: { '@': srcDir } },
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir,
    target: 'chrome123',
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1500,
  },
} satisfies UserConfig;

function pagesConfig(): UserConfig {
  return {
    ...common,
    root: srcDir,
    base: '/',
    publicDir: resolve(rootDir, 'public'),
    plugins: [react(), tesseractAssets()],
    build: {
      ...common.build,
      emptyOutDir: true,
      modulePreload: { polyfill: false },
      rolldownOptions: {
        input: {
          options: resolve(srcDir, 'options/index.html'),
          offscreen: resolve(srcDir, 'offscreen/index.html'),
          lens: resolve(srcDir, 'lens/index.html'),
        },
      },
    },
  };
}

function scriptConfig(entry: string, fileName: string, format: 'es' | 'iife'): UserConfig {
  return {
    ...common,
    publicDir: false,
    build: {
      ...common.build,
      emptyOutDir: false,
      copyPublicDir: false,
      lib: {
        entry: resolve(srcDir, entry),
        formats: [format],
        name: 'BravePlus',
        fileName: () => fileName,
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  switch (mode) {
    case 'background':
      return scriptConfig('background/index.ts', 'background.js', 'es');
    case 'content':
      return scriptConfig('content/index.ts', 'content.js', 'iife');
    default:
      return pagesConfig();
  }
});
