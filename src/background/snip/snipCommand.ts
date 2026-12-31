import type { EventMessage } from '@/shared/messages';

/**
 * Keyboard shortcut (Alt+Shift+S by default) to capture the active viewport and
 * open Brave+'s macOS-style region snip overlay (OCR, AI Vision, Copy, Save PNG).
 */
export function registerSnipCommand(): void {
  chrome.commands.onCommand.addListener((command, tab) => {
    if (command !== 'snip-screen' || tab?.id === undefined) return;
    const tabId = tab.id;
    const windowId = tab.windowId;
    void (async () => {
      try {
        const screenshotDataUrl = await chrome.tabs.captureVisibleTab(windowId, {
          format: 'png',
        });
        const message: EventMessage = {
          event: 'snip:start',
          payload: { screenshotDataUrl },
        };
        await chrome.tabs.sendMessage(tabId, message, { frameId: 0 });
      } catch {
        // Cannot capture restricted pages (chrome://, brave://, Web Store).
      }
    })();
  });
}
