/**
 * Generates the extension icons (public/icons/icon-{size}.png) without any
 * native dependencies: a tiny signed-distance-field rasterizer + zlib PNG encoder.
 *
 *   node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SIZES = [16, 32, 48, 128];
const SUPERSAMPLE = 4;
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public/icons');

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Signed distance to a rounded box centred at the origin. */
function sdRoundBox(x, y, half, radius) {
  const qx = Math.abs(x) - half + radius;
  const qy = Math.abs(y) - half + radius;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  return outside + Math.min(Math.max(qx, qy), 0) - radius;
}

/** Signed distance to a "plus" glyph made of two rounded bars. */
function sdPlus(x, y, arm, thickness) {
  const bar = (px, py, hx, hy) => {
    const qx = Math.abs(px) - hx + thickness;
    const qy = Math.abs(py) - hy + thickness;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - thickness;
  };
  return Math.min(bar(x, y, arm, thickness), bar(x, y, thickness, arm));
}

const lerp = (a, b, t) => a + (b - a) * t;

function shade(u, v) {
  // u, v in [-1, 1]; macOS-like squircle with a blue → indigo gradient.
  const box = sdRoundBox(u, v, 0.92, 0.42);
  if (box > 0) return null;
  const t = (v + 1) / 2;
  let r = lerp(64, 88, t);
  let g = lerp(156, 86, t);
  let b = lerp(255, 214, t);
  // Soft specular highlight on the upper half (Liquid Glass sheen).
  const sheen = Math.max(0, 1 - Math.hypot(u * 0.9, v + 0.95) / 1.25) * 0.35;
  r = lerp(r, 255, sheen);
  g = lerp(g, 255, sheen);
  b = lerp(b, 255, sheen);
  // Thin inner rim.
  const rim = box > -0.05 ? 0.25 : 0;
  r = lerp(r, 255, rim);
  g = lerp(g, 255, rim);
  b = lerp(b, 255, rim);
  if (sdPlus(u, v + 0.02, 0.5, 0.11) <= 0) return [255, 255, 255];
  return [r, g, b];
}

function render(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const n = size * SUPERSAMPLE;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const u = ((x * SUPERSAMPLE + sx + 0.5) / n) * 2 - 1;
          const v = ((y * SUPERSAMPLE + sy + 0.5) / n) * 2 - 1;
          const c = shade(u, v);
          if (!c) continue;
          r += c[0];
          g += c[1];
          b += c[2];
          a += 1;
        }
      }
      const i = (y * size + x) * 4;
      const samples = SUPERSAMPLE * SUPERSAMPLE;
      rgba[i] = a ? Math.round(r / a) : 0;
      rgba[i + 1] = a ? Math.round(g / a) : 0;
      rgba[i + 2] = a ? Math.round(b / a) : 0;
      rgba[i + 3] = Math.round((a / samples) * 255);
    }
  }
  return rgba;
}

mkdirSync(outDir, { recursive: true });
for (const size of SIZES) {
  const file = resolve(outDir, `icon-${size}.png`);
  writeFileSync(file, encodePng(size, render(size)));
  console.log(`✓ ${file}`);
}
