import { errorMessage, sendToBackground } from '@/shared/messages';
import type { AiSettings, TextToolsSettings } from '@/storage/schema';
import { t } from '@/utils/i18n';
import { debounce } from '@/utils/timing';
import { copyTextToClipboard } from '../ui/clipboard';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { positionAroundRect } from '../ui/position';
import { TextPopover } from './popover';

interface SelectionSnapshot {
  text: string;
  rect: DOMRect;
}

function getInputSelection(): SelectionSnapshot | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) return null;
  if (active instanceof HTMLInputElement) {
    const blocked = new Set(['password', 'hidden', 'checkbox', 'radio', 'range', 'file', 'color']);
    if (blocked.has(active.type)) return null;
  }
  const start = active.selectionStart;
  const end = active.selectionEnd;
  if (start === null || end === null || start === end) return null;
  const text = active.value.slice(start, end).trim();
  if (!text) return null;
  return { text, rect: active.getBoundingClientRect() };
}

function unionClientRects(rects: DOMRectList): DOMRect | null {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const r of Array.from(rects)) {
    if (r.width === 0 && r.height === 0) continue;
    if (r.left < left) left = r.left;
    if (r.top < top) top = r.top;
    if (r.right > right) right = r.right;
    if (r.bottom > bottom) bottom = r.bottom;
  }
  if (!Number.isFinite(left)) return null;
  return new DOMRect(left, top, Math.max(1, right - left), Math.max(1, bottom - top));
}

function getActiveSelection(): Selection | null {
  const docSel = window.getSelection();
  if (docSel && !docSel.isCollapsed && docSel.toString().trim()) return docSel;

  // Check open Shadow DOM selection (e.g. modern Web Components).
  let active = document.activeElement;
  while (active?.shadowRoot) {
    const shadow = active.shadowRoot as ShadowRoot & { getSelection?: () => Selection | null };
    const shadowSel = shadow.getSelection?.();
    if (shadowSel && !shadowSel.isCollapsed && shadowSel.toString().trim()) return shadowSel;
    active = active.shadowRoot.activeElement;
  }
  return docSel;
}

function getDocumentSelection(
  allowInputs: boolean,
  fallbackPoint: { x: number; y: number } | null,
): SelectionSnapshot | null {
  if (allowInputs) {
    const inputSel = getInputSelection();
    if (inputSel) return inputSel;
  }

  const selection = getActiveSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const text = selection.toString().trim();
  if (!text) return null;

  const range = selection.getRangeAt(0);
  // Prefer getClientRects() union — handles multi-line & flex/inline-block sites like SoundCloud
  // where getBoundingClientRect() can occasionally report 0x0.
  const union = unionClientRects(range.getClientRects());
  if (union) return { text, rect: union };

  const rect = range.getBoundingClientRect();
  if (rect.width > 0 || rect.height > 0) return { text, rect };

  if (fallbackPoint) {
    return { text, rect: new DOMRect(fallbackPoint.x - 10, fallbackPoint.y - 14, 20, 20) };
  }
  return null;
}

/**
 * Floating toolbar appearing beside selected text.
 * Uses capture-phase listeners and `selectionchange` tracking so SPA frameworks
 * that call `stopPropagation()` (such as SoundCloud, Notion, Discord) never block it.
 */
export class TextToolsController {
  private textSettings: TextToolsSettings;
  private aiSettings: AiSettings;
  private toolbar: HTMLDivElement | null = null;
  private moreBtn: HTMLButtonElement | null = null;
  private selectedText = '';
  private selectionRect: DOMRect | null = null;
  private pointerPressed = false;
  private lastPointerUp: { x: number; y: number } | null = null;
  private hideTimer: number | undefined;
  private readonly popover = new TextPopover();
  private scheduleCheck: ReturnType<typeof debounce<[]>>;

  private readonly onPointerDown: (event: PointerEvent) => void;
  private readonly onPointerUp: (event: PointerEvent) => void;
  private readonly onPointerCancel: () => void;
  private readonly onDblClick: (event: MouseEvent) => void;
  private readonly onKeyUp: (event: KeyboardEvent) => void;
  private readonly onSelectionChange: () => void;
  private readonly onKeyDown: (event: KeyboardEvent) => void;
  private readonly onScroll: () => void;

  constructor(textSettings: TextToolsSettings, aiSettings: AiSettings) {
    this.textSettings = textSettings;
    this.aiSettings = aiSettings;

    this.scheduleCheck = debounce(
      () => this.inspectSelection(),
      Math.max(0, Math.min(500, textSettings.showDelay)),
    );

    this.onPointerDown = (event: PointerEvent) => {
      if (getTahoeHost().containsEvent(event)) return;
      if (event.button === 0) this.pointerPressed = true;
      this.hideAll();
    };

    this.onPointerUp = (event: PointerEvent) => {
      this.pointerPressed = false;
      if (event.button !== 0 || getTahoeHost().containsEvent(event)) return;
      this.lastPointerUp = { x: event.clientX, y: event.clientY };
      this.scheduleCheck();
    };

    this.onPointerCancel = () => {
      this.pointerPressed = false;
    };

    this.onDblClick = (event: MouseEvent) => {
      if (getTahoeHost().containsEvent(event)) return;
      this.lastPointerUp = { x: event.clientX, y: event.clientY };
      this.scheduleCheck();
    };

    this.onKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return;
      if (event.shiftKey || event.key === 'a' || event.key === 'A') {
        this.scheduleCheck();
      }
    };

    this.onSelectionChange = () => {
      if (this.popover.isOpen) return;
      const snap = getDocumentSelection(this.textSettings.showInInputs, this.lastPointerUp);
      if (!snap || snap.text.length < this.textSettings.minLength) {
        this.scheduleHideToolbar();
        return;
      }
      this.cancelHideToolbar();
      if (!this.pointerPressed) {
        this.scheduleCheck();
      }
    };

    this.onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') this.hideAll();
    };

    this.onScroll = () => {
      if (!this.popover.isOpen) this.hideToolbar();
    };

    // Capture phase on window ensures site-level stopPropagation() cannot swallow events.
    window.addEventListener('pointerdown', this.onPointerDown, true);
    window.addEventListener('pointerup', this.onPointerUp, true);
    window.addEventListener('pointercancel', this.onPointerCancel, true);
    window.addEventListener('dblclick', this.onDblClick, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    document.addEventListener('selectionchange', this.onSelectionChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('scroll', this.onScroll, { passive: true, capture: true });
  }

  updateSettings(textSettings: TextToolsSettings, aiSettings: AiSettings): void {
    const delayChanged = textSettings.showDelay !== this.textSettings.showDelay;
    this.textSettings = textSettings;
    this.aiSettings = aiSettings;
    if (delayChanged) {
      this.scheduleCheck.cancel();
      this.scheduleCheck = debounce(
        () => this.inspectSelection(),
        Math.max(0, Math.min(500, textSettings.showDelay)),
      );
    }
    if (!textSettings.enabled || !this.hasAnyAction()) {
      this.hideAll();
    }
  }

  private hasMoreMenu(): boolean {
    return this.textSettings.translate || this.textSettings.ai;
  }

  private hasAnyAction(): boolean {
    return this.textSettings.copy || this.textSettings.google || this.hasMoreMenu();
  }

  private inspectSelection(): void {
    if (!this.textSettings.enabled || !this.hasAnyAction()) return;
    const snap = getDocumentSelection(this.textSettings.showInInputs, this.lastPointerUp);
    if (!snap || snap.text.length < this.textSettings.minLength) {
      if (!this.popover.isOpen) this.hideToolbar();
      return;
    }

    this.selectedText = snap.text;
    this.selectionRect = snap.rect;
    this.showToolbar(snap.rect);
  }

  private showToolbar(rect: DOMRect): void {
    this.cancelHideToolbar();
    this.popover.close(true);
    const host = getTahoeHost();

    if (!this.toolbar) {
      const el = document.createElement('div');
      el.className = 'bp-glass bp-toolbar bp-animated';
      el.setAttribute('role', 'toolbar');
      el.setAttribute('aria-label', t('Selected text actions', 'Действия с выделенным текстом'));
      el.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
      });
      this.toolbar = el;
      host.layer.appendChild(el);
    }

    this.rebuildToolbar(this.toolbar);

    const width = this.toolbar.offsetWidth || 220;
    const height = this.toolbar.offsetHeight || 42;
    const pos = positionAroundRect(rect, width, height, 10, 'above');
    this.toolbar.style.left = `${pos.left}px`;
    this.toolbar.style.top = `${pos.top}px`;

    requestAnimationFrame(() => {
      if (this.toolbar) this.toolbar.dataset.open = 'true';
    });
  }

  private rebuildToolbar(toolbar: HTMLDivElement): void {
    toolbar.textContent = '';
    this.moreBtn = null;

    if (this.textSettings.copy) {
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'bp-pill-btn';
      copyBtn.setAttribute('aria-label', t('Copy selected text', 'Копировать выделенный текст'));
      copyBtn.append(createIcon('copy', 16), document.createTextNode(t('Copy', 'Копировать')));
      copyBtn.addEventListener('click', () => {
        void this.copySelected(copyBtn);
      });
      toolbar.appendChild(copyBtn);
    }

    if (this.textSettings.google) {
      const googleBtn = document.createElement('button');
      googleBtn.type = 'button';
      googleBtn.className = 'bp-pill-btn';
      googleBtn.setAttribute('aria-label', t('Search on Google', 'Найти в Google'));
      googleBtn.append(createIcon('search', 16), document.createTextNode('Google'));
      googleBtn.addEventListener('click', () => {
        const query = this.selectedText;
        this.hideAll();
        void sendToBackground('text:search', { query }).catch((error: unknown) => {
          getTahoeHost().toast(errorMessage(error), 'error');
        });
      });
      toolbar.appendChild(googleBtn);
    }

    if (this.hasMoreMenu()) {
      if (toolbar.childElementCount > 0) {
        const sep = document.createElement('span');
        sep.className = 'bp-divider';
        sep.setAttribute('role', 'separator');
        sep.setAttribute('aria-orientation', 'vertical');
        toolbar.appendChild(sep);
      }

      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'bp-icon-btn';
      moreBtn.setAttribute('aria-label', t('More actions', 'Дополнительно'));
      moreBtn.setAttribute('aria-haspopup', 'dialog');
      moreBtn.setAttribute('aria-expanded', 'false');
      moreBtn.title = t('Translate or Ask AI', 'Перевести или спросить ИИ');
      moreBtn.appendChild(createIcon('more', 18));
      moreBtn.addEventListener('click', () => this.togglePopover(moreBtn));
      this.moreBtn = moreBtn;
      toolbar.appendChild(moreBtn);
    }
  }

  private async copySelected(button: HTMLButtonElement): Promise<void> {
    const text = this.selectedText;
    if (!text) return;
    try {
      await copyTextToClipboard(text);
      button.dataset.success = 'true';
      button.textContent = '';
      button.append(createIcon('check', 16), document.createTextNode(t('Copied', 'Скопировано')));
      window.setTimeout(() => this.hideToolbar(), 750);
    } catch (error) {
      getTahoeHost().toast(errorMessage(error), 'error');
    }
  }

  private togglePopover(trigger: HTMLButtonElement): void {
    if (this.popover.isOpen) {
      this.popover.close();
      return;
    }

    const anchorRect = trigger.getBoundingClientRect();
    trigger.dataset.active = 'true';
    trigger.setAttribute('aria-expanded', 'true');

    this.popover.open({
      text: this.selectedText,
      anchorRect: anchorRect.width > 0 ? anchorRect : (this.selectionRect ?? anchorRect),
      textSettings: this.textSettings,
      aiSettings: this.aiSettings,
      onClose: () => {
        delete trigger.dataset.active;
        trigger.setAttribute('aria-expanded', 'false');
      },
    });
  }

  private cancelHideToolbar(): void {
    if (this.hideTimer !== undefined) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = undefined;
    }
  }

  private scheduleHideToolbar(): void {
    this.cancelHideToolbar();
    const delay = Math.max(0, Math.min(1500, this.textSettings.hideDelay));
    if (delay === 0) {
      this.hideToolbar();
      return;
    }
    this.hideTimer = window.setTimeout(() => {
      this.hideTimer = undefined;
      this.hideToolbar();
    }, delay);
  }

  private hideToolbar(): void {
    this.cancelHideToolbar();
    if (!this.toolbar) return;
    this.toolbar.dataset.open = 'false';
    if (this.moreBtn) {
      delete this.moreBtn.dataset.active;
      this.moreBtn.setAttribute('aria-expanded', 'false');
    }
  }

  private hideAll(): void {
    this.scheduleCheck.cancel();
    this.popover.close();
    this.hideToolbar();
  }

  destroy(): void {
    this.hideAll();
    this.toolbar?.remove();
    this.toolbar = null;
    window.removeEventListener('pointerdown', this.onPointerDown, true);
    window.removeEventListener('pointerup', this.onPointerUp, true);
    window.removeEventListener('pointercancel', this.onPointerCancel, true);
    window.removeEventListener('dblclick', this.onDblClick, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    document.removeEventListener('selectionchange', this.onSelectionChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('scroll', this.onScroll, true);
  }
}
