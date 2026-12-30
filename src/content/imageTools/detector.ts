import { blobToDataUrl } from '@/utils/dataUrl';

export interface DetectedImage {
  element: Element;
  url: string;
  rect: DOMRect;
  kind: 'img' | 'background';
}

const BG_URL_RE = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;

function resolveUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'none') return null;
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  try {
    const resolved = new URL(trimmed, document.baseURI);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      return resolved.href;
    }
    return null;
  } catch {
    return null;
  }
}

function extractBackgroundImageUrl(bgImage: string): string | null {
  if (!bgImage || bgImage === 'none') return null;
  BG_URL_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BG_URL_RE.exec(bgImage)) !== null) {
    const candidate = match[2];
    if (!candidate) continue;
    const resolved = resolveUrl(candidate);
    if (resolved) return resolved;
  }
  return null;
}

function isLargeEnough(rect: DOMRect, minDimension: number): boolean {
  if (rect.width < minDimension || rect.height < minDimension) return false;
  // Also make sure a meaningful part of the image is visible inside the viewport.
  const visW = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
  const visH = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
  return visW >= 48 && visH >= 48;
}

function isVisible(style: CSSStyleDeclaration): boolean {
  if (style.visibility === 'hidden' || style.display === 'none') return false;
  return Number.parseFloat(style.opacity || '1') > 0.05;
}

function inspectElement(el: Element, minDimension: number): DetectedImage | null {
  if (el === document.documentElement || el === document.body) return null;
  if (el.hasAttribute('data-brave-plus')) return null;

  if (el instanceof HTMLImageElement) {
    if (!el.complete || el.naturalWidth === 0 || el.naturalHeight === 0) return null;
    if (el.naturalWidth < 32 && el.naturalHeight < 32) return null;
    const rect = el.getBoundingClientRect();
    if (!isLargeEnough(rect, minDimension)) return null;
    const style = getComputedStyle(el);
    if (!isVisible(style)) return null;
    const url = resolveUrl(el.currentSrc || el.src);
    if (!url) return null;
    return { element: el, url, rect, kind: 'img' };
  }

  if (el instanceof SVGImageElement) {
    const rect = el.getBoundingClientRect();
    if (!isLargeEnough(rect, minDimension)) return null;
    const href = el.href.baseVal || el.getAttribute('xlink:href') || '';
    const url = resolveUrl(href);
    if (!url) return null;
    return { element: el, url, rect, kind: 'img' };
  }

  if (el instanceof HTMLElement) {
    const style = getComputedStyle(el);
    if (!isVisible(style)) return null;
    const bgUrl = extractBackgroundImageUrl(style.backgroundImage);
    if (!bgUrl) return null;
    const rect = el.getBoundingClientRect();
    if (!isLargeEnough(rect, minDimension)) return null;
    // Ignore giant full-page wallpaper containers that cover almost the whole document.
    const coversViewport =
      rect.width >= window.innerWidth * 0.96 &&
      rect.height >= window.innerHeight * 0.96 &&
      el.children.length > 3;
    if (coversViewport) return null;
    return { element: el, url: bgUrl, rect, kind: 'background' };
  }

  return null;
}

/**
 * Finds the best image element under `(clientX, clientY)` using `elementsFromPoint`
 * so overlay links/shields on modern sites (Instagram, Pinterest, X, etc.) do not hide images.
 */
export function detectImageAtPoint(
  clientX: number,
  clientY: number,
  minDimension = 100,
): DetectedImage | null {
  const stack = document.elementsFromPoint(clientX, clientY);
  let fallbackBackground: DetectedImage | null = null;

  for (const el of stack) {
    if (el.hasAttribute('data-brave-plus')) continue;
    const found = inspectElement(el, minDimension);
    if (!found) continue;
    // Prefer genuine <img> over a parent container's background-image.
    if (found.kind === 'img') return found;
    fallbackBackground ??= found;
  }

  return fallbackBackground;
}

/**
 * Reads an in-page `blob:` (or same-origin) image into a `data:` URL so the
 * background worker can download, OCR, or send it to Google Lens reliably.
 */
export async function readLocalImageAsDataUrl(detected: DetectedImage): Promise<string | null> {
  if (detected.url.startsWith('data:')) return detected.url;
  if (!detected.url.startsWith('blob:')) return null;

  try {
    const response = await fetch(detected.url);
    if (response.ok) return await blobToDataUrl(await response.blob());
  } catch {
    /* fallback to canvas snapshot for <img> */
  }

  if (detected.element instanceof HTMLImageElement && detected.element.naturalWidth > 0) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = detected.element.naturalWidth;
      canvas.height = detected.element.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(detected.element, 0, 0);
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }
  return null;
}
