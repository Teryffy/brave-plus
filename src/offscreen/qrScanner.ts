import jsQR from 'jsqr';

interface DetectedBarcodeLike {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<DetectedBarcodeLike[]>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

let cachedDetector: BarcodeDetectorLike | null | undefined;

async function getNativeQrDetector(): Promise<BarcodeDetectorLike | null> {
  if (cachedDetector !== undefined) return cachedDetector;
  const ctor = (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (typeof ctor !== 'function') {
    cachedDetector = null;
    return null;
  }
  try {
    if (typeof ctor.getSupportedFormats === 'function') {
      const formats = await ctor.getSupportedFormats();
      if (!formats.includes('qr_code')) {
        cachedDetector = null;
        return null;
      }
    }
    cachedDetector = new ctor({ formats: ['qr_code'] });
    return cachedDetector;
  } catch {
    cachedDetector = null;
    return null;
  }
}

function scanCanvasWithJsQr(canvas: OffscreenCanvas): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
    inversionAttempts: 'attemptBoth',
  });
  const text = decoded?.data?.trim();
  return text ? text : null;
}

/**
 * Decodes a QR code from a fetched image data URL inside the offscreen document.
 * Uses hardware-accelerated `BarcodeDetector` when available (macOS) and falls back
 * to offline `jsQR` (Windows, Linux, dark/inverted QR codes, padded crops).
 */
export async function decodeQrFromDataUrl(dataUrl: string): Promise<string | null> {
  const blob = await fetch(dataUrl).then((r) => r.blob());
  const bitmap = await createImageBitmap(blob);

  try {
    const srcW = bitmap.width;
    const srcH = bitmap.height;
    if (srcW < 24 || srcH < 24) return null;

    // 1. Try native hardware BarcodeDetector on macOS first (very fast on full photos)
    const nativeDetector = await getNativeQrDetector();
    if (nativeDetector) {
      try {
        const hits = await nativeDetector.detect(bitmap);
        const first = hits.find((h) => typeof h.rawValue === 'string' && h.rawValue.trim().length);
        if (first?.rawValue) return first.rawValue.trim();
      } catch {
        /* fall through to jsQR */
      }
    }

    // 2. Render with a small quiet-zone padding (helps tight-cropped QR images decode)
    const maxDim = 1024;
    let scale = 1;
    if (Math.max(srcW, srcH) > maxDim) {
      scale = maxDim / Math.max(srcW, srcH);
    } else if (Math.max(srcW, srcH) < 240) {
      scale = 2;
    }

    const drawW = Math.max(1, Math.round(srcW * scale));
    const drawH = Math.max(1, Math.round(srcH * scale));
    const pad = 16;

    const canvas = new OffscreenCanvas(drawW + pad * 2, drawH + pad * 2);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    // White quiet zone handles transparent/dark-background QR PNGs cleanly
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = scale < 1;
    ctx.drawImage(bitmap, pad, pad, drawW, drawH);

    return scanCanvasWithJsQr(canvas);
  } finally {
    bitmap.close();
  }
}
