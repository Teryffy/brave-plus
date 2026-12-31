import { sendToBackground } from '@/shared/messages';
import type { ImageDownloadFormat } from '@/storage/schema';
import { imageFilename, mimeFromDataUrl } from '@/utils/filename';
import { t } from '@/utils/i18n';
import { readLocalImageAsDataUrl, type DetectedImage } from './detector';

async function convertDataUrl(dataUrl: string, target: 'png' | 'jpeg'): Promise<string> {
  const targetMime = target === 'png' ? 'image/png' : 'image/jpeg';
  const currentMime = mimeFromDataUrl(dataUrl);
  if (currentMime === targetMime) return dataUrl;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () =>
      reject(new Error(t('Could not convert image', 'Не удалось конвертировать изображение')));
    el.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 1;
  canvas.height = img.naturalHeight || 1;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  if (target === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL(targetMime, target === 'jpeg' ? 0.92 : undefined);
}

/**
 * Prepares the download URL and filename, optionally converting WebP/AVIF or
 * any format into clean PNG or JPEG so saved images open everywhere.
 */
export async function prepareImageDownload(
  target: DetectedImage,
  format: ImageDownloadFormat,
): Promise<{ url: string; filename?: string }> {
  const localDataUrl = await readLocalImageAsDataUrl(target);
  if (format === 'original') {
    return { url: localDataUrl ?? target.url };
  }

  const rawDataUrl = localDataUrl ?? (await sendToBackground('image:fetch', { url: target.url }));
  const converted = await convertDataUrl(rawDataUrl, format);
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const filename = imageFilename(target.url, mime);
  return { url: converted, filename };
}
