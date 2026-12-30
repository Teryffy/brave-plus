import { createWorker, OEM, type Worker } from 'tesseract.js';
import {
  errorMessage,
  type Envelope,
  type EventMessage,
  type OffscreenRequest,
} from '@/shared/messages';

/**
 * Offscreen document:
 * 1. Hosts the Tesseract.js OCR Web Worker using locally bundled worker & WASM
 *    cores (MV3 forbids remote scripts and service workers cannot spawn Workers).
 * 2. Provides a clipboard fallback when a content script runs in an insecure
 *    or unfocused context.
 */

const WORKER_PATH = chrome.runtime.getURL('vendor/tesseract/worker.min.js');
const CORE_PATH = chrome.runtime.getURL('vendor/tesseract/core');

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

async function getOcrWorker(languages: string[]): Promise<Worker> {
  const normalized = languages.length > 0 ? languages : ['eng', 'rus'];
  const langKey = normalized.join('+');

  if (activeWorker && activeLangKey === langKey) {
    return activeWorker;
  }

  if (activeWorker) {
    await activeWorker.terminate().catch(() => undefined);
    activeWorker = null;
    activeLangKey = '';
  }

  const worker = await createWorker(normalized, OEM.LSTM_ONLY, {
    workerPath: WORKER_PATH,
    corePath: CORE_PATH,
    workerBlobURL: false,
    logger: (info) => {
      emitProgress(info.status, info.progress);
    },
  });

  activeWorker = worker;
  activeLangKey = langKey;
  return worker;
}

async function runOcr(jobId: string, dataUrl: string, languages: string[]): Promise<string> {
  const task = jobQueue.then(async () => {
    activeJobId = jobId;
    emitProgress('loading tesseract core', 0.05);
    try {
      const worker = await getOcrWorker(languages);
      const result = await worker.recognize(dataUrl);
      return result.data.text.trim();
    } catch (error) {
      // Reset the worker on unexpected failure so subsequent jobs recover cleanly.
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
