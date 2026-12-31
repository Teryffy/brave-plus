import { errorMessage, sendToBackground, type SpellMatch } from '@/shared/messages';
import { addWord, getDictionary, isInDictionary, watchDictionary } from '@/storage/dictionary';
import type { SpellSettings } from '@/storage/schema';
import { t } from '@/utils/i18n';
import { debounce } from '@/utils/timing';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { clampToViewport } from '../ui/position';
import {
  extractEditableText,
  getEditableRoot,
  getWordAtContextEvent,
  type EditableWordTarget,
} from './wordAtCursor';

interface CachedFieldCheck {
  text: string;
  matches: SpellMatch[];
}

const MAX_SUGGESTIONS = 3;

/**
 * T9 Smart Spell Suggestions:
 * - Proactively spell-checks active text fields via LanguageTool (debounced) so
 *   right-clicking a misspelled word intercepts `contextmenu` synchronously and
 *   opens a native-feeling macOS Tahoe Liquid Glass suggestion menu immediately.
 * - Falls back to an on-demand check if the field has not been checked yet.
 * - Never auto-corrects without explicit user confirmation; honors the personal dictionary.
 */
export class SpellCheckController {
  private settings: SpellSettings;
  private dictionary = new Set<string>();
  private unwatchDictionary: (() => void) | null = null;
  private readonly cache = new WeakMap<HTMLElement, CachedFieldCheck>();
  private readonly inFlight = new WeakMap<HTMLElement, string>();
  private menu: HTMLDivElement | null = null;
  private checkToken = 0;

  private readonly scheduleFieldCheck: ReturnType<typeof debounce<[HTMLElement]>>;
  private readonly onInput: (event: Event) => void;
  private readonly onFocusIn: (event: FocusEvent) => void;
  private readonly onContextMenu: (event: MouseEvent) => void;
  private readonly onPointerDown: (event: PointerEvent) => void;
  private readonly onKeyDown: (event: KeyboardEvent) => void;

  constructor(settings: SpellSettings) {
    this.settings = settings;
    this.scheduleFieldCheck = debounce((root: HTMLElement) => {
      void this.prefetchField(root);
    }, 450);

    this.onInput = (event: Event) => {
      if (!this.settings.enabled) return;
      const root = getEditableRoot(event.target instanceof Element ? event.target : null);
      if (!root) return;
      const inputEvent = event as InputEvent;
      // Check slightly sooner after completing a word with whitespace or punctuation.
      if (inputEvent.data && /[\s.,!?;:]/.test(inputEvent.data)) {
        void this.prefetchField(root);
      } else {
        this.scheduleFieldCheck(root);
      }
    };

    this.onFocusIn = (event: FocusEvent) => {
      if (!this.settings.enabled) return;
      const root = getEditableRoot(event.target instanceof Element ? event.target : null);
      if (root) this.scheduleFieldCheck(root);
    };

    this.onContextMenu = (event: MouseEvent) => this.handleContextMenu(event);

    this.onPointerDown = (event: PointerEvent) => {
      if (this.menu && !getTahoeHost().containsEvent(event)) {
        this.closeMenu();
      }
    };

    this.onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.menu) {
        this.closeMenu();
      }
    };

    void this.loadDictionary();
    this.unwatchDictionary = watchDictionary((words) => {
      this.dictionary = new Set(words);
    });

    document.addEventListener('input', this.onInput, true);
    document.addEventListener('focusin', this.onFocusIn, true);
    document.addEventListener('contextmenu', this.onContextMenu, true);
    document.addEventListener('pointerdown', this.onPointerDown, true);
    window.addEventListener('keydown', this.onKeyDown);
  }

  private async loadDictionary(): Promise<void> {
    try {
      this.dictionary = new Set(await getDictionary());
    } catch {
      this.dictionary = new Set();
    }
  }

  updateSettings(settings: SpellSettings): void {
    this.settings = settings;
    if (!settings.enabled) this.closeMenu();
  }

  private async prefetchField(root: HTMLElement): Promise<void> {
    if (!this.settings.enabled || !root.isConnected) return;
    const text = extractEditableText(root);
    if (text.trim().length < 2) return;

    const cached = this.cache.get(root);
    if (cached && cached.text === text) return;
    if (this.inFlight.get(root) === text) return;

    this.inFlight.set(root, text);
    try {
      const result = await sendToBackground('spell:check', {
        text,
        language: this.settings.language,
      });
      this.cache.set(root, { text, matches: result.matches });
    } catch {
      /* background check fails silently; user is never interrupted while typing */
    } finally {
      if (this.inFlight.get(root) === text) this.inFlight.delete(root);
    }
  }

  private findMatchForWord(target: EditableWordTarget, matches: SpellMatch[]): SpellMatch | null {
    const lowerWord = target.word.toLocaleLowerCase();
    // Prefer exact offset match inside the full text.
    const exact = matches.find(
      (m) =>
        m.offset <= target.wordOffset &&
        target.wordOffset < m.offset + m.length &&
        m.suggestions.length > 0,
    );
    if (exact) return exact;

    // For contenteditable where contextText may be a single paragraph node, match by word text.
    return (
      matches.find((m) => m.word.toLocaleLowerCase() === lowerWord && m.suggestions.length > 0) ??
      null
    );
  }

  private handleContextMenu(event: MouseEvent): void {
    if (!this.settings.enabled) return;
    if (event.shiftKey || getTahoeHost().containsEvent(event)) return;

    const target = getWordAtContextEvent(event);
    if (!target) return;
    if (isInDictionary(this.dictionary, target.word)) return;

    const fullText = extractEditableText(target.element);
    const cached = this.cache.get(target.element);

    if (cached && cached.text === fullText) {
      const match = this.findMatchForWord(target, cached.matches);
      if (!match) return; // Spelled correctly — keep the browser's default context menu.
      event.preventDefault();
      event.stopPropagation();
      this.openMenu(
        target,
        match.suggestions.slice(0, MAX_SUGGESTIONS),
        event.clientX,
        event.clientY,
      );
      return;
    }

    // Cache miss (e.g. text was pasted and immediately right-clicked): check asynchronously
    // and show suggestions if an error is found without blocking normal menu on valid words.
    const token = ++this.checkToken;
    const x = event.clientX;
    const y = event.clientY;
    void (async () => {
      try {
        const result = await sendToBackground('spell:check', {
          text: target.contextText,
          language: this.settings.language,
        });
        if (target.contextText === fullText) {
          this.cache.set(target.element, { text: fullText, matches: result.matches });
        }
        if (token !== this.checkToken) return;
        const match = this.findMatchForWord(target, result.matches);
        if (match && !isInDictionary(this.dictionary, target.word)) {
          this.openMenu(target, match.suggestions.slice(0, MAX_SUGGESTIONS), x, y);
        }
      } catch {
        /* ignore offline / rate-limit errors */
      }
    })();
  }

  private openMenu(
    target: EditableWordTarget,
    suggestions: string[],
    clientX: number,
    clientY: number,
  ): void {
    this.closeMenu(true);
    const host = getTahoeHost();

    const menu = document.createElement('div');
    menu.className = 'bp-glass bp-glass-popover bp-spell-menu bp-animated';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', t('Spelling suggestions', 'Варианты исправления'));

    menu.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });

    const heading = document.createElement('div');
    heading.className = 'bp-popover-heading';
    heading.textContent = t('Replace with:', 'Исправить на:');
    menu.appendChild(heading);

    for (const suggestion of suggestions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bp-spell-option';
      btn.setAttribute('role', 'menuitem');

      const badge = document.createElement('span');
      badge.className = 'bp-spell-check';
      badge.appendChild(createIcon('check', 13, 2.4));

      const label = document.createElement('span');
      label.textContent = suggestion;

      btn.append(badge, label);
      btn.addEventListener('click', () => {
        this.closeMenu();
        target.replace(suggestion);
        // Refresh cached check for the updated text.
        this.scheduleFieldCheck(target.element);
      });
      menu.appendChild(btn);
    }

    const sep = document.createElement('div');
    sep.className = 'bp-popover-sep';
    menu.appendChild(sep);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'bp-popover-item';
    addBtn.setAttribute('role', 'menuitem');

    const addLeft = document.createElement('span');
    addLeft.className = 'bp-popover-item-left';
    addLeft.append(
      createIcon('addWord', 15),
      document.createTextNode(t(`Add "${target.word}"`, `Добавить «${target.word}»`)),
    );
    addBtn.appendChild(addLeft);
    addBtn.addEventListener('click', () => {
      this.closeMenu();
      void (async () => {
        try {
          const words = await addWord(target.word);
          this.dictionary = new Set(words);
          getTahoeHost().toast(
            t(`"${target.word}" added to dictionary`, `«${target.word}» добавлено в словарь`),
            'success',
          );
        } catch (error) {
          getTahoeHost().toast(errorMessage(error), 'error');
        }
      })();
    });
    menu.appendChild(addBtn);

    const hint = document.createElement('div');
    hint.className = 'bp-spell-hint';
    hint.textContent = t('Shift + Right-click — browser menu', 'Shift + ПКМ — меню браузера');
    menu.appendChild(hint);

    this.menu = menu;
    host.layer.appendChild(menu);

    const width = menu.offsetWidth || 236;
    const height = menu.offsetHeight || 190;
    const pos = clampToViewport(clientX + 4, clientY + 4, width, height);
    menu.style.left = `${pos.left}px`;
    menu.style.top = `${pos.top}px`;

    requestAnimationFrame(() => {
      if (this.menu === menu) menu.dataset.open = 'true';
    });
  }

  private closeMenu(immediate = false): void {
    this.checkToken++;
    const menu = this.menu;
    this.menu = null;
    if (!menu) return;
    if (immediate) {
      menu.remove();
      return;
    }
    menu.dataset.open = 'false';
    window.setTimeout(() => menu.remove(), 160);
  }

  destroy(): void {
    this.scheduleFieldCheck.cancel();
    this.closeMenu(true);
    this.unwatchDictionary?.();
    this.unwatchDictionary = null;
    document.removeEventListener('input', this.onInput, true);
    document.removeEventListener('focusin', this.onFocusIn, true);
    document.removeEventListener('contextmenu', this.onContextMenu, true);
    document.removeEventListener('pointerdown', this.onPointerDown, true);
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
