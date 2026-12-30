import { blobToDataUrl, isHttpUrl } from '@/utils/dataUrl';

const MAX_IMAGE_BYTES = 30 * 1024 * 1024;

/**
 * Fetches an image from the extension context. Host permissions let the
 * service worker read cross-origin images that the page itself could not
 * (no CORS restrictions), which is required for OCR / copy / Lens upload.
 */
export async function fetchImageAsDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  if (!isHttpUrl(url)) throw new Error('Этот тип ссылки на изображение не поддерживается');

  const response = await fetch(url, {
    credentials: 'include',
    cache: 'force-cache',
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Не удалось загрузить изображение (HTTP ${response.status})`);

  const blob = await response.blob();
  if (blob.size > MAX_IMAGE_BYTES) throw new Error('Изображение слишком большое');
  const type = blob.type || response.headers.get('content-type') || '';
  if (type && !type.startsWith('image/') && type !== 'application/octet-stream') {
    throw new Error('По ссылке находится не изображение');
  }
  return blobToDataUrl(blob);
}
