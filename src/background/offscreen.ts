const OFFSCREEN_PATH = 'offscreen/index.html';
let creating: Promise<void> | null = null;

/**
 * Offscreen document hosts the Tesseract OCR worker (service workers cannot
 * spawn Web Workers) and serves as a clipboard fallback.
 */
export async function ensureOffscreenDocument(): Promise<void> {
  const url = chrome.runtime.getURL(OFFSCREEN_PATH);
  const contexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
    documentUrls: [url],
  });
  if (contexts.length > 0) return;

  creating ??= chrome.offscreen
    .createDocument({
      url: OFFSCREEN_PATH,
      reasons: [chrome.offscreen.Reason.WORKERS, chrome.offscreen.Reason.CLIPBOARD],
      justification: 'Text recognition (OCR) in a Web Worker and clipboard fallback.',
    })
    .finally(() => {
      creating = null;
    });
  await creating;
}
