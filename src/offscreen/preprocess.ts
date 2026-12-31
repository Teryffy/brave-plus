/**
 * Pure OffscreenCanvas image preprocessing for local Tesseract.js OCR:
 * 1. Decodes PNG/JPEG/WebP/AVIF/SVG/GIF cleanly onto a white backdrop.
 * 2. Smart upscaling + auto-inversion (for dark-mode UI) + contrast stretching.
 * 3. Topological Depth-2 extractor for hollow white-fill / black-outline text
 *    commonly used on YouTube thumbnails, memes, and video subtitles.
 */

export interface DecodedSurface {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
}

const TARGET_MIN_WIDTH = 1400;
const MAX_DIMENSION = 2200;

async function blobFromCanvas(canvas: OffscreenCanvas | HTMLCanvasElement): Promise<Blob> {
  if (canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type: 'image/png' });
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Не удалось закодировать PNG для OCR');
  return blob;
}

function createSurface(width: number, height: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function computeScaledDimensions(srcW: number, srcH: number): { width: number; height: number } {
  const safeW = Math.max(1, srcW);
  const safeH = Math.max(1, srcH);
  let scale = 1;
  if (safeW < TARGET_MIN_WIDTH && safeH < TARGET_MIN_WIDTH) {
    scale = Math.min(2.5, TARGET_MIN_WIDTH / Math.max(safeW, safeH));
  }
  const maxSide = Math.max(safeW * scale, safeH * scale);
  if (maxSide > MAX_DIMENSION) {
    scale = MAX_DIMENSION / Math.max(safeW, safeH);
  }
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

/** Decodes any browser-supported image Data URL into an upscaled RGBA pixel buffer. */
export async function decodeImageForOcr(dataUrl: string): Promise<DecodedSurface> {
  const resp = await fetch(dataUrl);
  const srcBlob = await resp.blob();

  try {
    const bitmap = await createImageBitmap(srcBlob);
    try {
      const { width, height } = computeScaledDimensions(bitmap.width, bitmap.height);
      const canvas = createSurface(width, height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D недоступен');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      const rgba = ctx.getImageData(0, 0, width, height).data;
      return { width, height, rgba };
    } finally {
      bitmap.close();
    }
  } catch {
    const objectUrl = URL.createObjectURL(srcBlob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Не удалось декодировать изображение для OCR'));
        el.src = objectUrl;
      });
      const { width, height } = computeScaledDimensions(
        img.naturalWidth || 800,
        img.naturalHeight || 600,
      );
      const canvas = createSurface(width, height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D недоступен');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const rgba = ctx.getImageData(0, 0, width, height).data;
      return { width, height, rgba };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

async function grayBufferToPng(gray: Uint8Array, width: number, height: number): Promise<Blob> {
  const canvas = createSurface(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D недоступен');
  const imgData = ctx.createImageData(width, height);
  const out = imgData.data;
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const v = gray[i]!;
    out[p] = v;
    out[p + 1] = v;
    out[p + 2] = v;
    out[p + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return blobFromCanvas(canvas);
}

/**
 * Produces a clean grayscale, contrast-stretched PNG (automatically inverting
 * dark-mode screenshots so Tesseract always sees dark ink on a light page).
 */
export async function buildEnhancedPng(surface: DecodedSurface): Promise<Blob> {
  const { width, height, rgba } = surface;
  const total = width * height;
  const gray = new Uint8Array(total);
  const hist = new Uint32Array(256);
  let sum = 0;

  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const luma = (77 * rgba[p]! + 150 * rgba[p + 1]! + 29 * rgba[p + 2]!) >> 8;
    gray[i] = luma;
    hist[luma]! += 1;
    sum += luma;
  }

  // Compute 1% and 99% percentiles for clean autocontrast
  const lowCut = Math.floor(total * 0.01);
  const highCut = Math.floor(total * 0.99);
  let acc = 0;
  let minV = 0;
  let maxV = 255;
  for (let v = 0; v < 256; v++) {
    acc += hist[v]!;
    if (acc >= lowCut) {
      minV = v;
      break;
    }
  }
  acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v]!;
    if (acc >= highCut) {
      maxV = v;
      break;
    }
  }

  const span = Math.max(1, maxV - minV);
  // Invert dark-mode UI screenshots (dark backdrop with light text)
  const invert = sum / total < 105;

  for (let i = 0; i < total; i++) {
    let val = Math.round(((gray[i]! - minV) * 255) / span);
    if (val < 0) val = 0;
    else if (val > 255) val = 255;
    gray[i] = invert ? 255 - val : val;
  }

  return grayBufferToPng(gray, width, height);
}

/**
 * Extracts hollow white-fill / dark-outline text (memes, YouTube thumbnails, subtitles)
 * via topological nesting depth:
 *   Depth 0 = exterior background (border-connected or >2% area)
 *   Depth 1 = dark outline stroke touching Depth 0
 *   Depth 2 = enclosed bright letter core touching Depth 1 → rendered solid black on white
 * Counter-holes inside letters (O, e, a, p, R) sit at Depth 4 and remain white.
 */
export async function buildOutlinedTextPng(surface: DecodedSurface): Promise<Blob | null> {
  const { width: nw, height: nh, rgba } = surface;
  const total = nw * nh;

  // 1 = bright low-saturation core, 2 = dark outline, 0 = neutral
  const grid = new Uint8Array(total);
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const r = rgba[p]!;
    const g = rgba[p + 1]!;
    const b = rgba[p + 2]!;
    const luma = (77 * r + 150 * g + 29 * b) >> 8;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    if (luma <= 105) {
      grid[i] = 2;
    } else if (luma >= 160 && maxC - minC <= 70) {
      grid[i] = 1;
    }
  }

  // Dilate bright=1 into neutral=0 by 1px to bridge antialiased glyph edges
  const bridged = new Uint8Array(grid);
  for (let y = 1; y < nh - 1; y++) {
    const row = y * nw;
    for (let x = 1; x < nw - 1; x++) {
      const i = row + x;
      if (
        grid[i] === 0 &&
        (grid[i - 1] === 1 || grid[i + 1] === 1 || grid[i - nw] === 1 || grid[i + nw] === 1)
      ) {
        bridged[i] = 1;
      }
    }
  }

  const label = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // BFS 1: exterior non-dark pixels connected to image border → label 10 (Depth 0)
  for (let x = 0; x < nw; x++) {
    const top = x;
    const bot = (nh - 1) * nw + x;
    if (bridged[top] !== 2 && label[top] === 0) {
      label[top] = 10;
      queue[tail++] = top;
    }
    if (bridged[bot] !== 2 && label[bot] === 0) {
      label[bot] = 10;
      queue[tail++] = bot;
    }
  }
  for (let y = 0; y < nh; y++) {
    const left = y * nw;
    const right = left + nw - 1;
    if (bridged[left] !== 2 && label[left] === 0) {
      label[left] = 10;
      queue[tail++] = left;
    }
    if (bridged[right] !== 2 && label[right] === 0) {
      label[right] = 10;
      queue[tail++] = right;
    }
  }

  while (head < tail) {
    const idx = queue[head++]!;
    const x = idx % nw;
    const y = (idx - x) / nw;
    if (x > 0 && bridged[idx - 1] !== 2 && label[idx - 1] === 0) {
      label[idx - 1] = 10;
      queue[tail++] = idx - 1;
    }
    if (x + 1 < nw && bridged[idx + 1] !== 2 && label[idx + 1] === 0) {
      label[idx + 1] = 10;
      queue[tail++] = idx + 1;
    }
    if (y > 0 && bridged[idx - nw] !== 2 && label[idx - nw] === 0) {
      label[idx - nw] = 10;
      queue[tail++] = idx - nw;
    }
    if (y + 1 < nh && bridged[idx + nw] !== 2 && label[idx + nw] === 0) {
      label[idx + nw] = 10;
      queue[tail++] = idx + nw;
    }
  }

  // Mark huge interior non-dark regions (>2% of image area) as exterior background too
  const vis = new Uint8Array(total);
  const bigLimit = Math.floor(total * 0.02);
  for (let i = 0; i < total; i++) {
    if (bridged[i] === 2 || label[i] !== 0 || vis[i] !== 0) continue;
    head = 0;
    tail = 0;
    vis[i] = 1;
    queue[tail++] = i;
    while (head < tail) {
      const c = queue[head++]!;
      const cx = c % nw;
      const cy = (c - cx) / nw;
      if (cx > 0 && bridged[c - 1] !== 2 && label[c - 1] === 0 && vis[c - 1] === 0) {
        vis[c - 1] = 1;
        queue[tail++] = c - 1;
      }
      if (cx + 1 < nw && bridged[c + 1] !== 2 && label[c + 1] === 0 && vis[c + 1] === 0) {
        vis[c + 1] = 1;
        queue[tail++] = c + 1;
      }
      if (cy > 0 && bridged[c - nw] !== 2 && label[c - nw] === 0 && vis[c - nw] === 0) {
        vis[c - nw] = 1;
        queue[tail++] = c - nw;
      }
      if (cy + 1 < nh && bridged[c + nw] !== 2 && label[c + nw] === 0 && vis[c + nw] === 0) {
        vis[c + nw] = 1;
        queue[tail++] = c + nw;
      }
    }
    if (tail > bigLimit) {
      for (let k = 0; k < tail; k++) label[queue[k]!] = 10;
    }
  }

  // BFS 2: Depth 1 dark outline pixels touching label 10 → label 11
  head = 0;
  tail = 0;
  for (let i = 0; i < total; i++) {
    if (bridged[i] !== 2) continue;
    const x = i % nw;
    const y = (i - x) / nw;
    if (
      (x > 0 && label[i - 1] === 10) ||
      (x + 1 < nw && label[i + 1] === 10) ||
      (y > 0 && label[i - nw] === 10) ||
      (y + 1 < nh && label[i + nw] === 10)
    ) {
      label[i] = 11;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const idx = queue[head++]!;
    const x = idx % nw;
    const y = (idx - x) / nw;
    if (x > 0 && bridged[idx - 1] === 2 && label[idx - 1] === 0) {
      label[idx - 1] = 11;
      queue[tail++] = idx - 1;
    }
    if (x + 1 < nw && bridged[idx + 1] === 2 && label[idx + 1] === 0) {
      label[idx + 1] = 11;
      queue[tail++] = idx + 1;
    }
    if (y > 0 && bridged[idx - nw] === 2 && label[idx - nw] === 0) {
      label[idx - nw] = 11;
      queue[tail++] = idx - nw;
    }
    if (y + 1 < nh && bridged[idx + nw] === 2 && label[idx + nw] === 0) {
      label[idx + nw] = 11;
      queue[tail++] = idx + nw;
    }
  }

  // Depth 2 bright components touching Depth 1 dark outline → solid black ink
  const out = new Uint8Array(total);
  out.fill(255);
  vis.fill(0);
  const maxGlyphArea = Math.floor(total * 0.015);
  const maxGlyphH = Math.floor(nh * 0.22);
  const maxGlyphW = Math.floor(nw * 0.35);
  let inkPixels = 0;

  for (let i = 0; i < total; i++) {
    if (bridged[i] !== 1 || label[i] !== 0 || vis[i] !== 0) continue;
    head = 0;
    tail = 0;
    vis[i] = 1;
    queue[tail++] = i;
    let touchesD1 = false;
    let minX = i % nw;
    let maxX = minX;
    let minY = (i - minX) / nw;
    let maxY = minY;

    while (head < tail) {
      const c = queue[head++]!;
      const cx = c % nw;
      const cy = (c - cx) / nw;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;

      if (cx > 0) {
        const ni = c - 1;
        if (label[ni] === 11) touchesD1 = true;
        else if (bridged[ni] === 1 && label[ni] === 0 && vis[ni] === 0) {
          vis[ni] = 1;
          queue[tail++] = ni;
        }
      }
      if (cx + 1 < nw) {
        const ni = c + 1;
        if (label[ni] === 11) touchesD1 = true;
        else if (bridged[ni] === 1 && label[ni] === 0 && vis[ni] === 0) {
          vis[ni] = 1;
          queue[tail++] = ni;
        }
      }
      if (cy > 0) {
        const ni = c - nw;
        if (label[ni] === 11) touchesD1 = true;
        else if (bridged[ni] === 1 && label[ni] === 0 && vis[ni] === 0) {
          vis[ni] = 1;
          queue[tail++] = ni;
        }
      }
      if (cy + 1 < nh) {
        const ni = c + nw;
        if (label[ni] === 11) touchesD1 = true;
        else if (bridged[ni] === 1 && label[ni] === 0 && vis[ni] === 0) {
          vis[ni] = 1;
          queue[tail++] = ni;
        }
      }
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    if (touchesD1 && tail >= 18 && tail <= maxGlyphArea && bh <= maxGlyphH && bw <= maxGlyphW) {
      inkPixels += tail;
      for (let k = 0; k < tail; k++) out[queue[k]!] = 0;
    }
  }

  // Skip running OCR on the mask if virtually no outlined glyphs exist
  const density = inkPixels / total;
  if (density < 0.0025 || density > 0.35) return null;

  return grayBufferToPng(out, nw, nh);
}
