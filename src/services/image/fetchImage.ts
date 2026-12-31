import { blobToDataUrl, isHttpUrl } from '@/utils/dataUrl';

const MAX_IMAGE_BYTES = 30 * 1024 * 1024;

async function fetchWithFallback(url: string): Promise<Response> {
  try {
    const res = await fetch(url, {
      credentials: 'include',
      cache: 'default',
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return res;
    // Some strict CDNs reject cookie-bearing requests with 403/400; retry anonymously.
    const anon = await fetch(url, {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    return anon.ok ? anon : res;
  } catch {
    // Retry without cookies (fixes transient HTTP/3 resets and Brave Shields cookie blocks on CDNs like i.ytimg.com).
    return fetch(url, {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
  }
}

/**
 * Fetches an image from the extension context. Host permissions let the
 * service worker read cross-origin images that the page itself could not
 * (no CORS restrictions), which is required for OCR / copy / Lens upload.
 */
export async function fetchImageAsDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  if (!isHttpUrl(url)) throw new Error('This image URL scheme is not supported');

  const response = await fetchWithFallback(url);
  if (!response.ok) throw new Error(`Failed to fetch image (HTTP ${response.status})`);

  const blob = await response.blob();
  if (blob.size > MAX_IMAGE_BYTES) throw new Error('Image is too large');
  const type = blob.type || response.headers.get('content-type') || '';
  if (type && !type.startsWith('image/') && type !== 'application/octet-stream') {
    throw new Error('URL does not point to an image');
  }
  return blobToDataUrl(blob);
}
