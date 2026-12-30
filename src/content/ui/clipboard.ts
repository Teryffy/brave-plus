import { sendToBackground } from '@/shared/messages';

function legacyCopyText(text: string): boolean {
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;inset-inline-start:0;opacity:0;';
  document.body.appendChild(field);
  field.select();
  try {
    // Synchronous fallback for non-HTTPS pages where navigator.clipboard is unavailable.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    active?.focus({ preventScroll: true });
  }
}

/**
 * Copies plain text to the clipboard using the Async Clipboard API first,
 * falling back to synchronous `execCommand('copy')` (for non-HTTPS pages)
 * and finally the extension's offscreen document.
 */
export async function copyTextToClipboard(text: string): Promise<void> {
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    /* fall through to legacy and offscreen fallbacks */
  }
  if (legacyCopyText(text)) return;
  await sendToBackground('clipboard:write-text', { text });
}
