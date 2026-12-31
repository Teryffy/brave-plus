import { createWorker, OEM, type Worker } from 'tesseract.js';
import {
  errorMessage,
  type Envelope,
  type EventMessage,
  type OffscreenRequest,
} from '@/shared/messages';

/**
 * Offscreen document:
 * 1. Hosts the Tesseract.js OCR Web Worker using locally bundled worker, WASM
 *    cores, and bundled `eng`/`rus` traineddata so OCR works offline and never
 *    hangs on remote CDN failures.
 * 2. Converts WebP/AVIF/SVG/GIF inputs to clean PNG before recognition so
 *    Leptonica never stalls on unsupported image codecs.
 * 3. Provides a clipboard fallback when a content script runs in an insecure
 *    or unfocused context.
 */

const WORKER_PATH = chrome.runtime.getURL('vendor/tesseract/worker.min.js');
const CORE_PATH = chrome.runtime.getURL('vendor/tesseract/core');
const LOCAL_LANG_PATH = chrome.runtime.getURL('vendor/tesseract/lang');
const BUNDLED_LANGS = new Set(['eng', 'rus']);
const OCR_TIMEOUT_MS = 45_000;

let activeWorker: Worker | null = null;
let activeLangKey = '';
let activeJobId = '';
let jobQueue: Promise<unknown> = Promise.resolve();

function emitProgress(status: string, progress: number): void {
  if (!activeJobId) return;
  const message: EventMessage = {
    event: 'ocr:progress',
    payload: { jobId: activeJobId, status, progress },
  };
  void chrome.runtime.sendMessage(message).catch(() => undefined);
}

/** Maps Tesseract multi-stage 0..1 sub-progress into a monotonic 0.08..0.98 overall bar. */
function mapStageProgress(status: string, p: number): number {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(p) ? p : 0));
  switch (status.toLowerCase()) {
    case 'loading tesseract core':
      return 0.1 + clamped * 0.12;
    case 'initializing tesseract':
      return 0.22 + clamped * 0.13;
    case 'loading language traineddata':
      return 0.35 + clamped * 0.18;
    case 'initializing api':
      return 0.53 + clamped * 0.07;
    case 'recognizing text':
      return 0.6 + clamped * 0.38;
    default:
      return 0.12 + clamped * 0.8;
  }
}

/** Rasterizes any browser-decodable image (WebP, AVIF, SVG, JPEG, PNG) to clean PNG for Tesseract. */
async function ensurePngBlob(dataUrl: string): Promise<Blob> {
  const resp = await fetch(dataUrl);
  const srcBlob = await resp.blob();
  if (srcBlob.type === 'image/png' || srcBlob.type === 'image/jpeg') {
    return srcBlob;
  }

  try {
    const bitmap = await createImageBitmap(srcBlob);
    try {
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return srcBlob;
      // Paint white background for transparent PNG/WebP/SVG so dark text stays legible for OCR.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, bitmap.width, bitmap.height);
      ctx.drawImage(bitmap, 0, 0);
      return await canvas.convertToBlob({ type: 'image/png' });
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
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 800;
      canvas.height = img.naturalHeight || 600;
      const ctx = canvas.getContext('2d');
      if (!ctx) return srcBlob;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      return png ?? srcBlob;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(label)), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err: unknown) => {
        window.clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(errorMessage(err)));
      },
    );
  });
}

async function getOcrWorker(languages: string[]): Promise<Worker> {
  const normalized = languages.length > 0 ? languages : ['eng', 'rus'];
  const langKey = normalized.join('+');

  if (activeWorker && activeLangKey === langKey) {
    emitProgress('initializing api', 1);
    return activeWorker;
  }

  if (activeWorker) {
    await activeWorker.terminate().catch(() => undefined);
    activeWorker = null;
    activeLangKey = '';
  }

  const allLocal = normalized.every((l) => BUNDLED_LANGS.has(l));

  // Tesseract.js v7 swallows loadLanguage errors unless errorHandler rejects explicitly.
  let rejectInit: ((err: Error) => void) | null = null;
  const initError = new Promise<never>((_, reject) => {
    rejectInit = reject;
  });

  const workerPromise = createWorker(normalized, OEM.LSTM_ONLY, {
    workerPath: WORKER_PATH,
    corePath: CORE_PATH,
    ...(allLocal ? { langPath: LOCAL_LANG_PATH, cacheMethod: 'none' } : {}),
    workerBlobURL: false,
    logger: (info) => {
      emitProgress(info.status, mapStageProgress(info.status, info.progress));
    },
    errorHandler: (err: unknown) => {
      rejectInit?.(new Error(`Ошибка OCR: ${errorMessage(err)}`));
    },
  });

  const worker = await withTimeout(
    Promise.race([workerPromise, initError]),
    OCR_TIMEOUT_MS,
    'Превышено время инициализации OCR. Попробуйте выбрать языки «Русский» и «English» (работают офлайн).',
  );

  activeWorker = worker;
  activeLangKey = langKey;
  return worker;
}

async function runOcr(jobId: string, dataUrl: string, languages: string[]): Promise<string> {
  const task = jobQueue.then(async () => {
    activeJobId = jobId;
    emitProgress('loading tesseract core', 0.1);
    try {
      const [pngBlob, worker] = await Promise.all([
        ensurePngBlob(dataUrl),
        getOcrWorker(languages),
      ]);
      emitProgress('recognizing text', 0.62);
      const result = await withTimeout(
        worker.recognize(pngBlob),
        OCR_TIMEOUT_MS,
        'Превышено время распознавания изображения.',
      );
      emitProgress('recognizing text', 1);
      return result.data.text.trim();
    } catch (error) {
      if (activeWorker) {
        await activeWorker.terminate().catch(() => undefined);
        activeWorker = null;
        activeLangKey = '';
      }
      throw error;
    } finally {
      activeJobId = '';
    }
  });

  jobQueue = task.catch(() => undefined);
  return task;
}

function writeClipboardFallback(text: string): void {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    // Offscreen documents rely on execCommand('copy') for background clipboard fallback.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    const ok = document.execCommand('copy');
    if (!ok) throw new Error('Не удалось скопировать текст в буфер обмена');
  } finally {
    textarea.remove();
  }
}

function isOffscreenRequest(message: unknown): message is OffscreenRequest {
  return (
    typeof message === 'object' &&
    message !== null &&
    'target' in message &&
    message.target === 'offscreen' &&
    'type' in message &&
    typeof message.type === 'string'
  );
}

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (!isOffscreenRequest(message) || sender.id !== chrome.runtime.id) return false;

  void (async () => {
    let response: Envelope<unknown>;
    try {
      switch (message.type) {
        case 'offscreen:ping': {
          response = { ok: true, data: true };
          break;
        }
        case 'offscreen:ocr': {
          const { jobId, dataUrl, languages } = message.payload;
          response = { ok: true, data: await runOcr(jobId, dataUrl, languages) };
          break;
        }
        case 'offscreen:clipboard': {
          writeClipboardFallback(message.payload.text);
          response = { ok: true, data: undefined };
          break;
        }
      }
    } catch (error) {
      response = { ok: false, error: errorMessage(error) };
    }
    sendResponse(response);
  })();

  return true;
});
