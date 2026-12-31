import { sendToBackground } from '@/shared/messages';
import { dataUrlToBlob } from '@/utils/dataUrl';
import { t } from '@/utils/i18n';
import { readLocalImageAsDataUrl, type DetectedImage } from './detector';

async function blobToPng(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') return blob;

  // Rasterize JPEG/WebP/AVIF/SVG into PNG — Chromium ClipboardItem supports image/png universally.
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');
      ctx.drawImage(bitmap, 0, 0);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (png) return png;
    } finally {
      bitmap.close();
    }
  } catch {
    /* SVG blobs may fail createImageBitmap in some Chromium builds — fallback to HTMLImageElement */
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error(t('Could not decode image', 'Не удалось декодировать изображение')));
      el.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 512;
    canvas.height = img.naturalHeight || 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png)
      throw new Error(
        t('Could not convert image to PNG', 'Не удалось конвертировать изображение в PNG'),
      );
    return png;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function resolveImageBlob(detected: DetectedImage): Promise<Blob> {
  const localDataUrl = await readLocalImageAsDataUrl(detected);
  if (localDataUrl) return dataUrlToBlob(localDataUrl);

  // Fetch via the service worker to bypass page CORS restrictions.
  const dataUrl = await sendToBackground('image:fetch', { url: detected.url });
  return dataUrlToBlob(dataUrl);
}

/**
 * Copies the hovered image to the system clipboard as PNG.
 * Uses a Promise-backed ClipboardItem so Chrome preserves user-gesture activation
 * across the async background fetch and PNG conversion.
 */
export async function copyImageToClipboard(detected: DetectedImage): Promise<void> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error(
      t(
        'Copying images is only available on secure (HTTPS) pages',
        'Копирование изображений доступно только на защищённых (HTTPS) страницах',
      ),
    );
  }

  const pngPromise = (async () => blobToPng(await resolveImageBlob(detected)))();
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngPromise })]);
  } catch (error) {
    // Re-throw the underlying fetch/conversion error if that is what failed.
    await pngPromise;
    if (error instanceof Error) {
      throw new Error(
        t(
          'Browser blocked writing the image to the clipboard',
          'Браузер заблокировал запись изображения в буфер обмена',
        ),
        { cause: error },
      );
    }
    throw error;
  }
}
