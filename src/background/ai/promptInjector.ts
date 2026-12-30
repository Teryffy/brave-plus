import type { AiInjectConfig } from '@/services/ai/providers';

/**
 * For AI services without URL prefill support, the prompt is typed into the
 * chat editor once the tab finishes loading. Pending prompts are persisted in
 * `chrome.storage.session` so a service-worker restart does not lose them.
 */
interface PendingPrompt {
  prompt: string;
  config: AiInjectConfig;
  createdAt: number;
}

const KEY = 'pendingAiPrompts';
const EXPIRY_MS = 90_000;

async function readPending(): Promise<Record<string, PendingPrompt>> {
  const stored = await chrome.storage.session.get(KEY);
  return (stored[KEY] as Record<string, PendingPrompt> | undefined) ?? {};
}

async function takePending(tabId: number): Promise<PendingPrompt | null> {
  const pending = await readPending();
  const entry = pending[tabId];
  if (!entry) return null;
  Reflect.deleteProperty(pending, tabId);
  await chrome.storage.session.set({ [KEY]: pending });
  return Date.now() - entry.createdAt < EXPIRY_MS ? entry : null;
}

export async function queuePromptInjection(tabId: number, prompt: string, config: AiInjectConfig) {
  const pending = await readPending();
  pending[tabId] = { prompt, config, createdAt: Date.now() };
  await chrome.storage.session.set({ [KEY]: pending });

  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (tab?.status === 'complete') await injectPending(tabId);
}

async function injectPending(tabId: number): Promise<void> {
  const entry = await takePending(tabId);
  if (!entry) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: typePromptIntoEditor,
      args: [entry.prompt, entry.config.editor, entry.config.submit],
    });
  } catch (error) {
    console.warn('[Brave+] AI prompt injection failed', error);
  }
}

export function registerPromptInjector(): void {
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === 'complete') void injectPending(tabId);
  });
  chrome.tabs.onRemoved.addListener((tabId) => void takePending(tabId));
}

/**
 * Runs inside the AI page (serialized by chrome.scripting — must be self-contained).
 * Rich editors (ProseMirror, Quill, Lexical) accept synthetic `paste` events;
 * React-controlled textareas need the native value setter + an `input` event.
 */
async function typePromptIntoEditor(
  prompt: string,
  editorSelectors: string[],
  submitSelectors: string[],
): Promise<boolean> {
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const find = (selectors: string[]): HTMLElement | null => {
    for (const selector of selectors) {
      try {
        const el = document.querySelector<HTMLElement>(selector);
        if (el) return el;
      } catch {
        /* invalid selector in this browser version */
      }
    }
    return null;
  };

  let editor: HTMLElement | null = null;
  for (let i = 0; i < 80 && !editor; i++) {
    editor = find(editorSelectors);
    if (!editor) await sleep(250);
  }
  if (!editor) return false;
  editor.focus();

  if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
    const desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(editor), 'value');
    if (desc?.set) desc.set.call(editor, prompt);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    const data = new DataTransfer();
    data.setData('text/plain', prompt);
    editor.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
    await sleep(150);
    const probe = prompt.slice(0, 24).trim();
    if (probe && !editor.textContent?.includes(probe)) {
      editor.textContent = prompt;
      editor.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertText', data: prompt }),
      );
    }
  }

  await sleep(400);
  for (let i = 0; i < 20; i++) {
    const button = find(submitSelectors);
    const disabled =
      !button ||
      (button as HTMLButtonElement).disabled ||
      button.getAttribute('aria-disabled') === 'true';
    if (!disabled) {
      button.click();
      return true;
    }
    await sleep(250);
  }
  editor.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }),
  );
  return true;
}
