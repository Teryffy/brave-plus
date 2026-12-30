const WORD_CHAR = /[\p{L}\p{M}'’-]/u;
const BLOCKED_INPUT_TYPES = new Set([
  'password',
  'hidden',
  'checkbox',
  'radio',
  'range',
  'file',
  'color',
  'number',
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
]);

export interface EditableWordTarget {
  element: HTMLElement;
  word: string;
  /** Text sent to LanguageTool so grammar/language context stays accurate. */
  contextText: string;
  /** UTF-16 offset of `word` inside `contextText`. */
  wordOffset: number;
  replace: (replacement: string) => void;
}

export function isEditableField(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement) {
    return !el.readOnly && !el.disabled && !BLOCKED_INPUT_TYPES.has(el.type);
  }
  return el.isContentEditable;
}

export function getEditableRoot(el: Element | null): HTMLElement | null {
  if (!el) return null;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return isEditableField(el) ? el : null;
  }
  if (el instanceof HTMLElement && el.isContentEditable) {
    let root = el;
    while (root.parentElement && root.parentElement.isContentEditable) {
      root = root.parentElement;
    }
    return root;
  }
  return null;
}

function findWordBounds(text: string, cursor: number): { start: number; end: number } | null {
  if (!text) return null;
  let pos = Math.max(0, Math.min(cursor, text.length));

  // If cursor sits immediately after a word, step back one character into it.
  if (pos === text.length || !WORD_CHAR.test(text[pos] ?? '')) {
    if (pos > 0 && WORD_CHAR.test(text[pos - 1] ?? '')) {
      pos -= 1;
    } else {
      return null;
    }
  }

  let start = pos;
  while (start > 0 && WORD_CHAR.test(text[start - 1] ?? '')) start--;

  let end = pos + 1;
  while (end < text.length && WORD_CHAR.test(text[end] ?? '')) end++;

  // Strip stray leading/trailing hyphens or apostrophes.
  while (start < end && /['’-]/.test(text[start] ?? '')) start++;
  while (end > start && /['’-]/.test(text[end - 1] ?? '')) end--;

  return end - start >= 2 ? { start, end } : null;
}

function replaceInInput(
  field: HTMLInputElement | HTMLTextAreaElement,
  start: number,
  end: number,
  replacement: string,
): void {
  field.focus();
  field.setSelectionRange(start, end);

  // Prefer execCommand('insertText') so browser Undo stack and React/Vue controlled inputs update cleanly.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const inserted = document.execCommand('insertText', false, replacement);
  if (!inserted || field.value.slice(start, start + replacement.length) !== replacement) {
    field.setRangeText(replacement, start, end, 'end');
    field.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertReplacementText',
        data: replacement,
      }),
    );
  }
  field.dispatchEvent(new Event('change', { bubbles: true }));
}

function replaceInTextNode(
  root: HTMLElement,
  node: Text,
  start: number,
  end: number,
  replacement: string,
): void {
  root.focus();
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, end);

  const selection = window.getSelection();
  if (selection) {
    selection.removeAllRanges();
    selection.addRange(range);
  }

  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const inserted = document.execCommand('insertText', false, replacement);
  if (!inserted && node.isConnected) {
    node.replaceData(start, end - start, replacement);
    root.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertReplacementText',
        data: replacement,
      }),
    );
  }
}

interface CaretPositionLike {
  offsetNode: Node | null;
  offset: number;
}

function caretNodeAtPoint(clientX: number, clientY: number): CaretPositionLike | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => CaretPositionLike | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  if (typeof doc.caretPositionFromPoint === 'function') {
    const pos = doc.caretPositionFromPoint(clientX, clientY);
    if (pos) return pos;
  }
  // Fallback for Chromium builds prior to caretPositionFromPoint.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  if (typeof doc.caretRangeFromPoint === 'function') {
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    const range = doc.caretRangeFromPoint(clientX, clientY);
    if (range) return { offsetNode: range.startContainer, offset: range.startOffset };
  }
  return null;
}

export function extractEditableText(root: HTMLElement): string {
  if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) {
    return root.value;
  }
  return root.innerText || root.textContent || '';
}

/**
 * Resolves the word under the right-click pointer inside any `<input>`,
 * `<textarea>`, or `contenteditable` field.
 */
export function getWordAtContextEvent(event: MouseEvent): EditableWordTarget | null {
  const rawTarget = event.target instanceof Element ? event.target : null;
  const root = getEditableRoot(rawTarget);
  if (!root) return null;

  if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) {
    const text = root.value;
    const selStart = root.selectionStart ?? 0;
    const selEnd = root.selectionEnd ?? selStart;

    let bounds: { start: number; end: number } | null = null;
    if (selEnd > selStart && selEnd - selStart <= 60 && !/\s/.test(text.slice(selStart, selEnd))) {
      bounds = { start: selStart, end: selEnd };
    } else {
      bounds = findWordBounds(text, selStart);
    }
    if (!bounds) return null;

    const word = text.slice(bounds.start, bounds.end);
    return {
      element: root,
      word,
      contextText: text,
      wordOffset: bounds.start,
      replace: (replacement) => replaceInInput(root, bounds.start, bounds.end, replacement),
    };
  }

  const caret = caretNodeAtPoint(event.clientX, event.clientY);
  if (!caret || !(caret.offsetNode instanceof Text) || !root.contains(caret.offsetNode)) {
    return null;
  }
  const textNode = caret.offsetNode;
  const nodeText = textNode.data;
  const bounds = findWordBounds(nodeText, caret.offset);
  if (!bounds) return null;

  const word = nodeText.slice(bounds.start, bounds.end);
  return {
    element: root,
    word,
    contextText: nodeText,
    wordOffset: bounds.start,
    replace: (replacement) =>
      replaceInTextNode(root, textNode, bounds.start, bounds.end, replacement),
  };
}
