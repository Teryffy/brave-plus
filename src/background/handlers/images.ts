import { recognizeImageWithAi } from '@/services/ai/visionOcr';
import { fetchImageAsDataUrl } from '@/services/image/fetchImage';
import { sendToOffscreen, type EventMessage, type OcrProgress } from '@/shared/messages';
import { getSettings } from '@/storage/settings';
import { isHttpUrl } from '@/utils/dataUrl';
import { imageFilename, mimeFromDataUrl } from '@/utils/filename';
import { ensureOffscreenDocument } from '../offscreen';
import { openTabNextTo } from '../tabs/openTab';
import type { Handlers } from '../router';

const LENS_KEY_PREFIX = 'lens:';

export const downloadImage: Handlers['image:download'] = async ({ url, filename }) => {
  const name =
    filename ?? imageFilename(url, url.startsWith('data:') ? mimeFromDataUrl(url) : null);
  return chrome.downloads.download({
    url,
    filename: name,
    saveAs: false,
    conflictAction: 'uniquify',
  });
};

export const fetchImage: Handlers['image:fetch'] = ({ url }) => fetchImageAsDataUrl(url);

export const searchWithLens: Handlers['image:lens'] = async ({ url, dataUrl }, sender) => {
  if (url && isHttpUrl(url)) {
    await openTabNextTo(
      `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(url)}`,
      sender,
    );
    return;
  }
  const image = dataUrl ?? (url ? await fetchImageAsDataUrl(url) : null);
  if (!image) throw new Error('Нет изображения для поиска');
  const id = crypto.randomUUID();
  await chrome.storage.session.set({ [LENS_KEY_PREFIX + id]: image });
  await openTabNextTo(chrome.runtime.getURL(`lens/index.html#${id}`), sender);
};

/** Called by the Lens uploader page to receive (and consume) the pending image. */
export const takeLensImage: Handlers['lens:take-image'] = async ({ id }) => {
  const key = LENS_KEY_PREFIX + id;
  const stored = await chrome.storage.session.get(key);
  await chrome.storage.session.remove(key);
  const image = stored[key];
  if (typeof image !== 'string') throw new Error('Изображение уже было отправлено или устарело');
  return image;
};

/** jobId → { tabId, frameId }, so OCR progress reaches the exact tab/frame. */
const ocrJobs = new Map<string, { tabId: number; frameId?: number }>();

export const recognizeText: Handlers['image:ocr'] = async ({ jobId, url, dataUrl }, sender) => {
  const image = dataUrl ?? (url ? await fetchImageAsDataUrl(url) : null);
  if (!image) throw new Error('Нет изображения для распознавания');
  const { ocr } = await getSettings();
  if (sender.tab?.id !== undefined) {
    ocrJobs.set(jobId, { tabId: sender.tab.id, frameId: sender.frameId });
  }
  try {
    await ensureOffscreenDocument();
    return await sendToOffscreen('offscreen:ocr', {
      jobId,
      dataUrl: image,
      languages: ocr.languages,
    });
  } finally {
    ocrJobs.delete(jobId);
  }
};

export const recognizeTextWithAi: Handlers['image:ocr-ai'] = async ({ url, dataUrl, prompt }) => {
  const image = dataUrl ?? (url ? await fetchImageAsDataUrl(url) : null);
  if (!image) throw new Error('Нет изображения для ИИ-распознавания');
  const { ai } = await getSettings();
  return recognizeImageWithAi(image, ai, prompt);
};

export const scanQrCode: Handlers['image:qr'] = async ({ url, dataUrl }) => {
  const image = dataUrl ?? (url ? await fetchImageAsDataUrl(url) : null);
  if (!image) return null;
  await ensureOffscreenDocument();
  return sendToOffscreen('offscreen:qr', { dataUrl: image });
};

export const captureVisibleTab: Handlers['screen:capture-visible'] = async (_payload, sender) => {
  return chrome.tabs.captureVisibleTab(sender.tab?.windowId, { format: 'png' });
};

export function relayOcrProgress(progress: OcrProgress): void {
  const target = ocrJobs.get(progress.jobId);
  if (!target) return;
  const message: EventMessage = { event: 'ocr:progress', payload: progress };
  const options = target.frameId !== undefined ? { frameId: target.frameId } : undefined;
  chrome.tabs.sendMessage(target.tabId, message, options).catch(() => undefined);
}
