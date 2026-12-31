import {
  errorMessage,
  isEventMessage,
  sendToBackground,
  type OcrProgress,
} from '@/shared/messages';
import { t } from '@/utils/i18n';
import { copyTextToClipboard } from '../ui/clipboard';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { clampToViewport } from '../ui/position';
import { readLocalImageAsDataUrl, type DetectedImage } from './detector';

function translateStatus(status: string): string {
  switch (status.toLowerCase()) {
    case 'loading tesseract core':
      return t('Loading OCR engine…', 'Загрузка движка OCR…');
    case 'initializing tesseract':
      return t('Initializing Tesseract…', 'Инициализация Tesseract…');
    case 'loading language traineddata':
      return t('Loading language model…', 'Загрузка языковой модели…');
    case 'initializing api':
      return t('Preparing recognition…', 'Подготовка распознавания…');
    case 'recognizing text':
      return t('Recognizing text…', 'Распознавание текста…');
    default:
      return t('Processing image…', 'Обработка изображения…');
  }
}

interface OcrSource {
  url?: string;
  dataUrl?: string;
}

export interface DataUrlRecognizeOptions {
  useAi?: boolean;
  prompt?: string;
  title?: string;
}

/**
 * Floating draggable macOS Tahoe Liquid Glass HUD for Tesseract OCR + AI Vision results.
 */
export class OcrModal {
  private modal: HTMLDivElement | null = null;
  private activeJobId = '';
  private lastPct = 5;
  private lastSource: OcrSource | null = null;
  private progressLabel: HTMLSpanElement | null = null;
  private progressPct: HTMLSpanElement | null = null;
  private progressBar: HTMLDivElement | null = null;
  private readonly onRuntimeMessage: (message: unknown) => void;
  private readonly onKeyDown: (event: KeyboardEvent) => void;

  constructor() {
    this.onRuntimeMessage = (message: unknown) => {
      if (isEventMessage(message) && message.event === 'ocr:progress') {
        this.handleProgress(message.payload);
      }
    };
    this.onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.modal) this.close();
    };
    chrome.runtime.onMessage.addListener(this.onRuntimeMessage);
    window.addEventListener('keydown', this.onKeyDown);
  }

  async recognize(detected: DetectedImage): Promise<void> {
    const jobId = crypto.randomUUID();
    this.openLoading(
      detected.rect,
      jobId,
      t('Text Recognition (OCR)', 'Распознавание текста (OCR)'),
      t('Loading image…', 'Загрузка изображения…'),
    );

    try {
      const dataUrl = await readLocalImageAsDataUrl(detected);
      const source: OcrSource = dataUrl ? { dataUrl } : { url: detected.url };
      this.lastSource = source;
      const text = await sendToBackground('image:ocr', { jobId, ...source });
      if (this.activeJobId !== jobId) return;
      this.renderResult(text, 'Tesseract OCR');
    } catch (error) {
      if (this.activeJobId !== jobId) return;
      this.renderError(errorMessage(error));
    }
  }

  async recognizeDataUrl(
    dataUrl: string,
    anchorRect: DOMRect,
    options: DataUrlRecognizeOptions = {},
  ): Promise<void> {
    const jobId = crypto.randomUUID();
    this.lastSource = { dataUrl };

    if (options.useAi) {
      this.openLoading(
        anchorRect,
        jobId,
        options.title ?? t('AI Vision Recognition', 'Распознавание (AI Vision)'),
        t('Analyzing image with AI…', 'Анализ изображения через ИИ…'),
        true,
      );
      try {
        const res = await sendToBackground('image:ocr-ai', {
          dataUrl,
          prompt: options.prompt,
        });
        if (this.activeJobId !== jobId) return;
        this.renderResult(res.answer, res.engine, true);
      } catch (error) {
        if (this.activeJobId !== jobId) return;
        this.renderError(errorMessage(error), false);
      }
      return;
    }

    this.openLoading(
      anchorRect,
      jobId,
      options.title ?? t('Text Recognition (OCR)', 'Распознавание текста (OCR)'),
      t('Loading image…', 'Загрузка изображения…'),
    );
    try {
      const text = await sendToBackground('image:ocr', { jobId, dataUrl });
      if (this.activeJobId !== jobId) return;
      this.renderResult(text, 'Tesseract OCR');
    } catch (error) {
      if (this.activeJobId !== jobId) return;
      this.renderError(errorMessage(error));
    }
  }

  private async refineWithAi(): Promise<void> {
    const source = this.lastSource;
    const body = this.modal?.querySelector('.bp-ocr-body');
    if (!source || !this.modal || !body) return;

    const jobId = crypto.randomUUID();
    this.activeJobId = jobId;
    body.textContent = '';

    const box = document.createElement('div');
    box.className = 'bp-progress-box';
    const row = document.createElement('div');
    row.className = 'bp-loading';
    row.style.padding = '0';
    row.append(
      createIcon('spinner', 16),
      document.createTextNode(
        t('Refining text with AI Vision…', 'Уточняем текст через AI Vision…'),
      ),
    );
    box.appendChild(row);
    body.appendChild(box);

    try {
      const res = await sendToBackground('image:ocr-ai', source);
      if (this.activeJobId !== jobId) return;
      this.renderResult(res.answer, res.engine, true);
    } catch (error) {
      if (this.activeJobId !== jobId) return;
      this.renderError(errorMessage(error), false);
    }
  }

  private openLoading(
    anchorRect: DOMRect,
    jobId: string,
    heading: string,
    initialLabel: string,
    indeterminate = false,
  ): void {
    this.close(true);
    this.activeJobId = jobId;
    this.lastPct = 5;
    const host = getTahoeHost();

    const modal = document.createElement('div');
    modal.className = 'bp-glass bp-glass-popover bp-ocr-modal bp-animated';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', heading);

    const header = document.createElement('div');
    header.className = 'bp-ocr-header';

    const title = document.createElement('div');
    title.className = 'bp-panel-title';
    title.append(createIcon(indeterminate ? 'ai' : 'ocr', 17), document.createTextNode(heading));

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bp-mini-btn';
    closeBtn.setAttribute('aria-label', t('Close', 'Закрыть'));
    closeBtn.title = t('Close (Esc)', 'Закрыть (Esc)');
    closeBtn.appendChild(createIcon('close', 16));
    closeBtn.addEventListener('click', () => this.close());

    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'bp-ocr-body';

    const progressBox = document.createElement('div');
    progressBox.className = 'bp-progress-box';

    const progressRow = document.createElement('div');
    progressRow.className = 'bp-progress-row';

    const labelWrap = document.createElement('span');
    labelWrap.className = 'bp-loading';
    labelWrap.style.padding = '0';
    const statusText = document.createElement('span');
    statusText.textContent = initialLabel;
    labelWrap.append(createIcon('spinner', 15), statusText);

    const pct = document.createElement('span');
    pct.textContent = indeterminate ? '' : '5%';

    progressRow.append(labelWrap, pct);

    const track = document.createElement('div');
    track.className = 'bp-progress-track';
    const bar = document.createElement('div');
    bar.className = 'bp-progress-bar';
    bar.style.width = indeterminate ? '68%' : '5%';
    track.appendChild(bar);

    progressBox.append(progressRow, track);
    body.appendChild(progressBox);

    modal.append(header, body);
    host.layer.appendChild(modal);

    this.modal = modal;
    this.progressLabel = statusText;
    this.progressPct = pct;
    this.progressBar = bar;

    this.attachDrag(header, modal);

    const pos = clampToViewport(
      anchorRect.left + anchorRect.width / 2 - 210,
      anchorRect.top + 24,
      420,
      240,
    );
    modal.style.left = `${pos.left}px`;
    modal.style.top = `${pos.top}px`;

    requestAnimationFrame(() => {
      modal.dataset.open = 'true';
    });
  }

  private handleProgress(update: OcrProgress): void {
    if (!this.modal || update.jobId !== this.activeJobId) return;
    const pct = Math.max(this.lastPct, Math.min(100, Math.round(update.progress * 100)));
    this.lastPct = pct;
    if (this.progressLabel) this.progressLabel.textContent = translateStatus(update.status);
    if (this.progressPct) this.progressPct.textContent = `${pct}%`;
    if (this.progressBar) this.progressBar.style.width = `${pct}%`;
  }

  private buildAiRefineButton(): HTMLButtonElement {
    const aiBtn = document.createElement('button');
    aiBtn.type = 'button';
    aiBtn.className = 'bp-btn-ghost';
    aiBtn.title = t(
      'Recognize image more accurately with AI Vision (Gemini / OpenAI / AI)',
      'Распознать картинку точнее через AI Vision (Gemini / OpenAI / ИИ)',
    );
    aiBtn.append(createIcon('ai', 14), document.createTextNode(t('Sharper (AI)', 'Точнее (ИИ)')));
    aiBtn.addEventListener('click', () => {
      void this.refineWithAi();
    });
    return aiBtn;
  }

  private renderResult(text: string, engineLabel?: string, alreadyAi = false): void {
    const body = this.modal?.querySelector('.bp-ocr-body');
    if (!this.modal || !body) return;
    body.textContent = '';

    if (!text) {
      const empty = document.createElement('div');
      empty.className = 'bp-progress-box';
      empty.style.fontSize = '13px';
      empty.textContent = t(
        'No readable text detected in this image.',
        'На изображении не удалось обнаружить читаемый текст.',
      );
      body.appendChild(empty);

      if (!alreadyAi && this.lastSource) {
        const footer = document.createElement('div');
        footer.className = 'bp-panel-footer';
        footer.style.marginTop = '10px';
        footer.append(document.createElement('span'), this.buildAiRefineButton());
        body.appendChild(footer);
      }
      return;
    }

    const textarea = document.createElement('textarea');
    textarea.className = 'bp-ocr-textarea';
    textarea.value = text;
    textarea.setAttribute('aria-label', t('Recognized text', 'Распознанный текст'));
    body.appendChild(textarea);

    const footer = document.createElement('div');
    footer.className = 'bp-panel-footer';
    footer.style.marginTop = '10px';

    const meta = document.createElement('span');
    meta.className = 'bp-popover-meta';
    meta.textContent = engineLabel
      ? `${engineLabel} · ${text.length} ${t('chars', 'симв.')}`
      : `${t('Chars', 'Символов')}: ${text.length}`;

    const actions = document.createElement('div');
    actions.className = 'bp-ai-footer-btns';

    if (!alreadyAi && this.lastSource) {
      actions.appendChild(this.buildAiRefineButton());
    }

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'bp-btn-primary';
    copyBtn.append(createIcon('copy', 15), document.createTextNode(t('Copy', 'Копировать')));
    copyBtn.addEventListener('click', () => {
      void (async () => {
        try {
          await copyTextToClipboard(textarea.value);
          copyBtn.textContent = '';
          copyBtn.append(
            createIcon('check', 15),
            document.createTextNode(t('Copied', 'Скопировано')),
          );
          getTahoeHost().toast(
            t('Recognized text copied', 'Распознанный текст скопирован'),
            'success',
          );
          window.setTimeout(() => {
            if (!copyBtn.isConnected) return;
            copyBtn.textContent = '';
            copyBtn.append(
              createIcon('copy', 15),
              document.createTextNode(t('Copy', 'Копировать')),
            );
          }, 1800);
        } catch (error) {
          getTahoeHost().toast(errorMessage(error), 'error');
        }
      })();
    });

    actions.appendChild(copyBtn);
    footer.append(meta, actions);
    body.appendChild(footer);
    textarea.focus();
  }

  private renderError(message: string, offerAi = true): void {
    const body = this.modal?.querySelector('.bp-ocr-body');
    if (!body) return;
    body.textContent = '';
    const err = document.createElement('div');
    err.className = 'bp-error';
    err.textContent = message;
    body.appendChild(err);

    if (offerAi && this.lastSource) {
      const footer = document.createElement('div');
      footer.className = 'bp-panel-footer';
      footer.style.marginTop = '10px';
      footer.append(document.createElement('span'), this.buildAiRefineButton());
      body.appendChild(footer);
    }
  }

  private attachDrag(handle: HTMLElement, modal: HTMLElement): void {
    handle.addEventListener('pointerdown', (event) => {
      if ((event.target as Element).closest('button')) return;
      event.preventDefault();
      const startX = event.clientX;
      const startY = event.clientY;
      const rect = modal.getBoundingClientRect();
      const origLeft = rect.left;
      const origTop = rect.top;

      const onMove = (moveEvent: PointerEvent) => {
        const next = clampToViewport(
          origLeft + (moveEvent.clientX - startX),
          origTop + (moveEvent.clientY - startY),
          rect.width,
          rect.height,
        );
        modal.style.left = `${next.left}px`;
        modal.style.top = `${next.top}px`;
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  close(immediate = false): void {
    this.activeJobId = '';
    this.progressLabel = null;
    this.progressPct = null;
    this.progressBar = null;
    const modal = this.modal;
    this.modal = null;
    if (!modal) return;
    if (immediate) {
      modal.remove();
      return;
    }
    modal.dataset.open = 'false';
    window.setTimeout(() => modal.remove(), 180);
  }

  destroy(): void {
    this.close(true);
    this.lastSource = null;
    chrome.runtime.onMessage.removeListener(this.onRuntimeMessage);
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
