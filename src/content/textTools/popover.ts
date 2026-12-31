import { getAiProvider } from '@/services/ai/providers';
import { errorMessage, sendToBackground } from '@/shared/messages';
import type { AiSettings, TextToolsSettings } from '@/storage/schema';
import { t } from '@/utils/i18n';
import { LANGUAGES, languageName, resolveTargetLanguage } from '@/utils/language';
import { copyTextToClipboard } from '../ui/clipboard';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { positionAroundRect } from '../ui/position';

export interface PopoverOpenArgs {
  text: string;
  anchorRect: DOMRect;
  textSettings: TextToolsSettings;
  aiSettings: AiSettings;
  onClose?: () => void;
}

const AI_QUICK_ACTIONS = [
  {
    id: 'explain',
    label: () => t('Explain', 'Объяснить'),
    instruction: () => t('Explain clearly and concisely:', 'Объясни понятно и по существу:'),
  },
  {
    id: 'summary',
    label: () => t('Summarize', 'Кратко'),
    instruction: () =>
      t('Summarize the key points briefly:', 'Сделай краткую выжимку (главные мысли):'),
  },
  {
    id: 'simple',
    label: () => t('ELI5', 'Простыми словами'),
    instruction: () =>
      t(
        'Explain in the simplest possible terms, as if for a beginner:',
        'Объясни максимально простыми словами, как для новичка:',
      ),
  },
  {
    id: 'answer',
    label: () => t('Answer', 'Ответить'),
    instruction: () =>
      t('Give a direct and helpful answer to this:', 'Дай точный и полезный ответ на это:'),
  },
] as const;

/**
 * Floating Popover opened from the "…" button in Text Tools.
 * Supports three seamless modes inside the same window:
 *   1. Action menu ("Перевести", "Спросить ИИ")
 *   2. Inline translation view
 *   3. Inline AI assistant view (answers right inside the Popover + follow-up input)
 */
export class TextPopover {
  private el: HTMLDivElement | null = null;
  private onCloseCb: (() => void) | undefined;
  private requestToken = 0;

  get isOpen(): boolean {
    return this.el !== null;
  }

  open(args: PopoverOpenArgs): void {
    this.close(true);
    this.onCloseCb = args.onClose;

    const host = getTahoeHost();
    const popover = document.createElement('div');
    popover.className = 'bp-glass bp-glass-popover bp-popover bp-animated';
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-label', t('More actions', 'Дополнительные действия'));

    popover.addEventListener('pointerdown', (event) => {
      // Allow interactive controls (<select>, <input>) to receive focus normally.
      if (
        !(event.target instanceof HTMLSelectElement) &&
        !(event.target instanceof HTMLInputElement)
      ) {
        event.preventDefault();
      }
      event.stopPropagation();
    });

    this.el = popover;
    this.renderMenu(popover, args);
    host.layer.appendChild(popover);
    this.reposition(args.anchorRect);

    requestAnimationFrame(() => {
      if (this.el === popover) popover.dataset.open = 'true';
    });
  }

  private renderMenu(popover: HTMLDivElement, args: PopoverOpenArgs): void {
    popover.className = 'bp-glass bp-glass-popover bp-popover bp-animated';
    popover.textContent = '';

    if (args.textSettings.translate) {
      const translateItem = document.createElement('button');
      translateItem.type = 'button';
      translateItem.className = 'bp-popover-item';

      const left = document.createElement('span');
      left.className = 'bp-popover-item-left';
      left.append(
        createIcon('translate', 17),
        document.createTextNode(t('Translate', 'Перевести')),
      );

      const meta = document.createElement('span');
      meta.className = 'bp-popover-meta';
      meta.textContent = resolveTargetLanguage(args.textSettings.translateTarget).toUpperCase();

      translateItem.append(left, meta);
      translateItem.addEventListener('click', () => {
        void this.openTranslateView(popover, args);
      });
      popover.appendChild(translateItem);
    }

    if (args.textSettings.ai) {
      const provider = getAiProvider(args.aiSettings.provider);
      const aiItem = document.createElement('button');
      aiItem.type = 'button';
      aiItem.className = 'bp-popover-item';

      const left = document.createElement('span');
      left.className = 'bp-popover-item-left';
      left.append(createIcon('ai', 17), document.createTextNode(t('Ask AI', 'Спросить ИИ')));

      const meta = document.createElement('span');
      meta.className = 'bp-popover-meta';
      meta.textContent = args.aiSettings.mode === 'inline' ? t('Inline', 'В окне') : provider.name;

      aiItem.append(left, meta);
      aiItem.addEventListener('click', () => {
        if (args.aiSettings.mode === 'inline') {
          void this.openAiView(popover, args);
        } else {
          void this.openAiTab(args.text);
        }
      });
      popover.appendChild(aiItem);
    }
  }

  private async openAiTab(text: string, customPrompt?: string): Promise<void> {
    this.close();
    try {
      await sendToBackground('ai:ask', customPrompt ? { text, customPrompt } : { text });
    } catch (error) {
      getTahoeHost().toast(errorMessage(error), 'error');
    }
  }

  private async openAiView(popover: HTMLDivElement, args: PopoverOpenArgs): Promise<void> {
    popover.className = 'bp-glass bp-glass-popover bp-ai-panel bp-animated';
    popover.dataset.open = 'true';
    popover.textContent = '';

    const provider = getAiProvider(args.aiSettings.provider);
    let latestAnswer = '';
    let activeInstruction = AI_QUICK_ACTIONS[0].instruction();
    let collapsed = false;

    const header = document.createElement('div');
    header.className = 'bp-panel-header';

    const title = document.createElement('div');
    title.className = 'bp-panel-title';
    title.append(createIcon('ai', 16), document.createTextNode(t('AI Answer', 'Ответ ИИ')));

    const headerActions = document.createElement('div');
    headerActions.className = 'bp-header-actions';

    const collapseBtn = document.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.className = 'bp-mini-btn';
    collapseBtn.setAttribute('aria-label', t('Collapse AI answer', 'Свернуть ответ ИИ'));
    collapseBtn.title = t('Collapse / expand', 'Свернуть / развернуть');
    collapseBtn.appendChild(createIcon('collapse', 16));

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bp-mini-btn';
    closeBtn.setAttribute('aria-label', t('Close', 'Закрыть'));
    closeBtn.title = t('Close (Esc)', 'Закрыть (Esc)');
    closeBtn.appendChild(createIcon('close', 16));
    closeBtn.addEventListener('click', () => this.close());

    headerActions.append(collapseBtn, closeBtn);
    header.append(title, headerActions);

    const chipsRow = document.createElement('div');
    chipsRow.className = 'bp-ai-chips';
    const chipButtons: HTMLButtonElement[] = [];

    const answerBox = document.createElement('div');
    answerBox.className = 'bp-ai-answer';

    const inputRow = document.createElement('form');
    inputRow.className = 'bp-ai-input-row';

    const customInput = document.createElement('input');
    customInput.type = 'text';
    customInput.className = 'bp-ai-input';
    customInput.placeholder = t('Ask a follow-up question…', 'Задать свой вопрос по тексту…');
    customInput.setAttribute('aria-label', t('Custom AI prompt', 'Свой вопрос ИИ'));

    const sendBtn = document.createElement('button');
    sendBtn.type = 'submit';
    sendBtn.className = 'bp-btn-primary';
    sendBtn.setAttribute('aria-label', t('Send question', 'Отправить вопрос'));
    sendBtn.appendChild(createIcon('send', 14));

    inputRow.append(customInput, sendBtn);

    const footer = document.createElement('div');
    footer.className = 'bp-panel-footer';

    const meta = document.createElement('span');
    meta.className = 'bp-popover-meta';

    const footerBtns = document.createElement('div');
    footerBtns.className = 'bp-ai-footer-btns';

    const openWebBtn = document.createElement('button');
    openWebBtn.type = 'button';
    openWebBtn.className = 'bp-btn-ghost';
    openWebBtn.title = `${t('Open in', 'Открыть в')} ${provider.name}`;
    openWebBtn.append(createIcon('external', 13), document.createTextNode(provider.name));
    openWebBtn.addEventListener('click', () => {
      const prompt = customInput.value.trim()
        ? `${customInput.value.trim()}\n\n${args.text}`
        : `${activeInstruction}\n\n${args.text}`;
      void this.openAiTab(args.text, prompt);
    });

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'bp-btn-ghost';
    copyBtn.style.visibility = 'hidden';
    copyBtn.append(createIcon('copy', 14), document.createTextNode(t('Copy', 'Копировать')));
    copyBtn.addEventListener('click', () => {
      if (!latestAnswer) return;
      void (async () => {
        try {
          await copyTextToClipboard(latestAnswer);
          copyBtn.textContent = '';
          copyBtn.append(
            createIcon('check', 14),
            document.createTextNode(t('Copied', 'Скопировано')),
          );
          window.setTimeout(() => {
            if (!copyBtn.isConnected) return;
            copyBtn.textContent = '';
            copyBtn.append(
              createIcon('copy', 14),
              document.createTextNode(t('Copy', 'Копировать')),
            );
          }, 1500);
        } catch (error) {
          getTahoeHost().toast(errorMessage(error), 'error');
        }
      })();
    });

    footerBtns.append(copyBtn, openWebBtn);
    footer.append(meta, footerBtns);

    collapseBtn.addEventListener('click', () => {
      collapsed = !collapsed;
      chipsRow.style.display = collapsed ? 'none' : 'flex';
      answerBox.style.display = collapsed ? 'none' : 'block';
      inputRow.style.display = collapsed ? 'none' : 'flex';
      footer.style.display = collapsed ? 'none' : 'flex';
      collapseBtn.textContent = '';
      collapseBtn.appendChild(createIcon(collapsed ? 'expand' : 'collapse', 16));
      this.reposition(args.anchorRect);
    });

    const runQuery = async (instruction: string, activeChip?: HTMLButtonElement) => {
      const token = ++this.requestToken;
      activeInstruction = instruction;
      latestAnswer = '';
      copyBtn.style.visibility = 'hidden';
      meta.textContent = '';
      for (const chip of chipButtons) {
        chip.dataset.active = String(chip === activeChip);
      }

      answerBox.textContent = '';
      const loading = document.createElement('div');
      loading.className = 'bp-loading';
      loading.append(
        createIcon('spinner', 15),
        document.createTextNode(t('AI is thinking…', 'ИИ формирует ответ…')),
      );
      answerBox.appendChild(loading);
      this.reposition(args.anchorRect);

      try {
        const result = await sendToBackground('ai:inline', {
          text: args.text,
          instruction,
        });
        if (token !== this.requestToken || this.el !== popover) return;
        latestAnswer = result.answer;
        answerBox.textContent = result.answer;
        meta.textContent = result.engine;
        copyBtn.style.visibility = 'visible';
        this.reposition(args.anchorRect);
      } catch (error) {
        if (token !== this.requestToken || this.el !== popover) return;
        answerBox.textContent = '';
        const err = document.createElement('div');
        err.className = 'bp-error';
        err.textContent = errorMessage(error);
        answerBox.appendChild(err);
        this.reposition(args.anchorRect);
      }
    };

    for (const action of AI_QUICK_ACTIONS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'bp-ai-chip';
      chip.textContent = action.label();
      chip.addEventListener('click', () => {
        void runQuery(action.instruction(), chip);
      });
      chipButtons.push(chip);
      chipsRow.appendChild(chip);
    }

    inputRow.addEventListener('submit', (event) => {
      event.preventDefault();
      const q = customInput.value.trim();
      if (!q) return;
      void runQuery(q);
    });

    popover.append(header, chipsRow, answerBox, inputRow, footer);
    this.reposition(args.anchorRect);

    await runQuery(AI_QUICK_ACTIONS[0].instruction(), chipButtons[0]);
  }

  private async openTranslateView(popover: HTMLDivElement, args: PopoverOpenArgs): Promise<void> {
    popover.className = 'bp-glass bp-glass-popover bp-translate-panel bp-animated';
    popover.dataset.open = 'true';
    popover.textContent = '';

    let targetLang = resolveTargetLanguage(args.textSettings.translateTarget);
    let collapsed = false;
    let latestTranslation = '';

    const header = document.createElement('div');
    header.className = 'bp-panel-header';

    const title = document.createElement('div');
    title.className = 'bp-panel-title';
    title.append(createIcon('translate', 16), document.createTextNode(t('Translation', 'Перевод')));

    const actions = document.createElement('div');
    actions.className = 'bp-header-actions';

    const collapseBtn = document.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.className = 'bp-mini-btn';
    collapseBtn.setAttribute('aria-label', t('Collapse translation', 'Свернуть перевод'));
    collapseBtn.title = t('Collapse / expand', 'Свернуть / развернуть');
    collapseBtn.appendChild(createIcon('collapse', 16));

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bp-mini-btn';
    closeBtn.setAttribute('aria-label', t('Close translation', 'Закрыть перевод'));
    closeBtn.title = t('Close (Esc)', 'Закрыть (Esc)');
    closeBtn.appendChild(createIcon('close', 16));
    closeBtn.addEventListener('click', () => this.close());

    actions.append(collapseBtn, closeBtn);
    header.append(title, actions);

    const langRow = document.createElement('div');
    langRow.className = 'bp-lang-row';

    const sourceBadge = document.createElement('span');
    sourceBadge.className = 'bp-lang-badge';
    sourceBadge.textContent = t('Auto', 'Авто');

    const arrow = document.createElement('span');
    arrow.textContent = '→';
    arrow.setAttribute('aria-hidden', 'true');

    const langSelect = document.createElement('select');
    langSelect.className = 'bp-select';
    langSelect.setAttribute('aria-label', t('Target language', 'Язык перевода'));
    for (const lang of LANGUAGES) {
      const option = document.createElement('option');
      option.value = lang.code;
      option.textContent = lang.name;
      if (lang.code === targetLang) option.selected = true;
      langSelect.appendChild(option);
    }

    langRow.append(sourceBadge, arrow, langSelect);

    const body = document.createElement('div');
    body.className = 'bp-translate-body';

    const footer = document.createElement('div');
    footer.className = 'bp-panel-footer';

    const providerMeta = document.createElement('span');
    providerMeta.className = 'bp-popover-meta';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'bp-btn-ghost';
    copyBtn.append(createIcon('copy', 14), document.createTextNode(t('Copy', 'Копировать')));
    copyBtn.addEventListener('click', () => {
      if (!latestTranslation) return;
      void (async () => {
        try {
          await copyTextToClipboard(latestTranslation);
          copyBtn.textContent = '';
          copyBtn.append(
            createIcon('check', 14),
            document.createTextNode(t('Copied', 'Скопировано')),
          );
          window.setTimeout(() => {
            if (!copyBtn.isConnected) return;
            copyBtn.textContent = '';
            copyBtn.append(
              createIcon('copy', 14),
              document.createTextNode(t('Copy', 'Копировать')),
            );
          }, 1500);
        } catch (error) {
          getTahoeHost().toast(errorMessage(error), 'error');
        }
      })();
    });

    footer.append(providerMeta, copyBtn);

    collapseBtn.addEventListener('click', () => {
      collapsed = !collapsed;
      body.dataset.collapsed = String(collapsed);
      langRow.style.display = collapsed ? 'none' : 'flex';
      footer.style.display = collapsed ? 'none' : 'flex';
      collapseBtn.textContent = '';
      collapseBtn.appendChild(createIcon(collapsed ? 'expand' : 'collapse', 16));
      collapseBtn.setAttribute(
        'aria-label',
        collapsed
          ? t('Expand translation', 'Развернуть перевод')
          : t('Collapse translation', 'Свернуть перевод'),
      );
      this.reposition(args.anchorRect);
    });

    popover.append(header, langRow, body, footer);
    this.reposition(args.anchorRect);

    const runTranslate = async (lang: string) => {
      const token = ++this.requestToken;
      latestTranslation = '';
      copyBtn.style.visibility = 'hidden';
      providerMeta.textContent = '';
      body.textContent = '';

      const loading = document.createElement('div');
      loading.className = 'bp-loading';
      loading.append(
        createIcon('spinner', 15),
        document.createTextNode(t('Translating…', 'Переводим…')),
      );
      body.appendChild(loading);
      this.reposition(args.anchorRect);

      try {
        const result = await sendToBackground('text:translate', { text: args.text, target: lang });
        if (token !== this.requestToken || this.el !== popover) return;
        latestTranslation = result.text;
        sourceBadge.textContent = languageName(result.sourceLang);
        if (LANGUAGES.some((l) => l.code === result.targetLang)) {
          langSelect.value = result.targetLang;
        }
        body.textContent = result.text;
        providerMeta.textContent = result.provider;
        copyBtn.style.visibility = 'visible';
        this.reposition(args.anchorRect);
      } catch (error) {
        if (token !== this.requestToken || this.el !== popover) return;
        body.textContent = '';
        const err = document.createElement('div');
        err.className = 'bp-error';
        err.textContent = errorMessage(error);
        body.appendChild(err);
        this.reposition(args.anchorRect);
      }
    };

    langSelect.addEventListener('change', () => {
      targetLang = langSelect.value;
      void runTranslate(targetLang);
    });

    await runTranslate(targetLang);
  }

  private reposition(anchorRect: DOMRect): void {
    if (!this.el) return;
    const width = this.el.offsetWidth || 240;
    const height = this.el.offsetHeight || 110;
    const pos = positionAroundRect(anchorRect, width, height, 8, 'below');
    this.el.style.left = `${pos.left}px`;
    this.el.style.top = `${pos.top}px`;
  }

  close(immediate = false): void {
    this.requestToken++;
    const popover = this.el;
    const onClose = this.onCloseCb;
    this.el = null;
    this.onCloseCb = undefined;
    if (!popover) return;
    if (immediate) {
      popover.remove();
    } else {
      popover.dataset.open = 'false';
      window.setTimeout(() => popover.remove(), 170);
    }
    onClose?.();
  }
}
