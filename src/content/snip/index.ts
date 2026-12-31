import { errorMessage, isEventMessage, sendToBackground } from '@/shared/messages';
import { dataUrlToBlob } from '@/utils/dataUrl';
import { t } from '@/utils/i18n';
import type { OcrModal } from '../imageTools/ocrModal';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { clampToViewport } from '../ui/position';

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function cropScreenshot(screenshotDataUrl: string, rect: CropRect): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Не удалось обработать снимок экрана'));
    el.src = screenshotDataUrl;
  });

  const scaleX = img.naturalWidth / Math.max(1, window.innerWidth);
  const scaleY = img.naturalHeight / Math.max(1, window.innerHeight);

  const sx = Math.max(0, Math.round(rect.x * scaleX));
  const sy = Math.max(0, Math.round(rect.y * scaleY));
  const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round(rect.width * scaleX)));
  const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round(rect.height * scaleY)));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D недоступен');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  return canvas.toDataURL('image/png');
}

/**
 * macOS-style region snip overlay triggered by `Alt + Shift + S`.
 * Lets the user drag any rectangle on the page (including paused video, PDF, canvas)
 * and immediately run local OCR, AI Vision OCR, Ask AI, Copy PNG, or Save PNG.
 */
export class ScreenSnipController {
  private readonly ocrModal: OcrModal;
  private backdrop: HTMLDivElement | null = null;
  private actionBar: HTMLDivElement | null = null;
  private readonly onRuntimeMessage: (message: unknown) => void;
  private readonly onKeyDown: (event: KeyboardEvent) => void;

  constructor(ocrModal: OcrModal) {
    this.ocrModal = ocrModal;
    this.onRuntimeMessage = (message: unknown) => {
      if (window !== window.top) return;
      if (isEventMessage(message) && message.event === 'snip:start') {
        this.openOverlay(message.payload.screenshotDataUrl);
      }
    };
    this.onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (this.backdrop || this.actionBar)) {
        event.preventDefault();
        this.close();
      }
    };

    chrome.runtime.onMessage.addListener(this.onRuntimeMessage);
    window.addEventListener('keydown', this.onKeyDown, true);
  }

  private openOverlay(screenshotDataUrl: string): void {
    this.close();
    const host = getTahoeHost();

    const backdrop = document.createElement('div');
    backdrop.className = 'bp-snip-backdrop';

    const hint = document.createElement('div');
    hint.className = 'bp-glass bp-snip-hint';
    hint.append(
      createIcon('scissors', 15),
      document.createTextNode(
        t('Drag to select a region · Esc to cancel', 'Выделите область экрана · Esc — отмена'),
      ),
    );

    const box = document.createElement('div');
    box.className = 'bp-snip-box';
    const sizePill = document.createElement('span');
    sizePill.className = 'bp-snip-size';
    box.appendChild(sizePill);

    backdrop.append(hint, box);
    host.layer.appendChild(backdrop);
    this.backdrop = backdrop;

    let startX = 0;
    let startY = 0;
    let dragging = false;
    let currentRect: CropRect = { x: 0, y: 0, width: 0, height: 0 };

    backdrop.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      this.actionBar?.remove();
      this.actionBar = null;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      currentRect = { x: startX, y: startY, width: 0, height: 0 };
      box.style.display = 'block';
      box.style.left = `${startX}px`;
      box.style.top = `${startY}px`;
      box.style.width = '0px';
      box.style.height = '0px';
      sizePill.textContent = '0 × 0';
      backdrop.setPointerCapture(e.pointerId);
    });

    backdrop.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const x = Math.min(startX, e.clientX);
      const y = Math.min(startY, e.clientY);
      const width = Math.abs(e.clientX - startX);
      const height = Math.abs(e.clientY - startY);
      currentRect = { x, y, width, height };
      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
      box.style.width = `${width}px`;
      box.style.height = `${height}px`;
      sizePill.textContent = `${Math.round(width)} × ${Math.round(height)}`;
    });

    backdrop.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      e.preventDefault();
      e.stopPropagation();
      if (currentRect.width < 16 || currentRect.height < 16) {
        box.style.display = 'none';
        return;
      }
      void this.showCropActions(screenshotDataUrl, currentRect);
    });
  }

  private async showCropActions(screenshotDataUrl: string, rect: CropRect): Promise<void> {
    let cropDataUrl: string;
    try {
      cropDataUrl = await cropScreenshot(screenshotDataUrl, rect);
    } catch (err) {
      getTahoeHost().toast(errorMessage(err), 'error');
      this.close();
      return;
    }

    const host = getTahoeHost();
    const anchor = new DOMRect(rect.x, rect.y, rect.width, rect.height);

    const bar = document.createElement('div');
    bar.className = 'bp-glass bp-toolbar bp-snip-actions bp-animated';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', t('Screen region actions', 'Действия с областью экрана'));
    bar.addEventListener('pointerdown', (e) => e.stopPropagation());

    const addBtn = (
      icon: 'ocr' | 'ai' | 'copy' | 'download' | 'close',
      label: string,
      onClick: () => void,
    ) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = label ? 'bp-pill-btn' : 'bp-icon-btn';
      btn.title = label || t('Close', 'Закрыть');
      btn.appendChild(createIcon(icon, 15));
      if (label) btn.appendChild(document.createTextNode(label));
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      });
      bar.appendChild(btn);
    };

    addBtn('ocr', 'OCR', () => {
      this.close();
      void this.ocrModal.recognizeDataUrl(cropDataUrl, anchor);
    });

    addBtn('ai', t('OCR (AI)', 'OCR (ИИ)'), () => {
      this.close();
      void this.ocrModal.recognizeDataUrl(cropDataUrl, anchor, { useAi: true });
    });

    addBtn('ai', t('Ask AI', 'Спросить ИИ'), () => {
      this.close();
      void this.ocrModal.recognizeDataUrl(cropDataUrl, anchor, {
        useAi: true,
        title: t('AI Region Analysis', 'ИИ-анализ области'),
        prompt: t(
          'Briefly and accurately explain what is shown in this screen region. If it contains a question, error, or code, help solve it.',
          'Кратко, точно и по существу объясни, что изображено на этом фрагменте экрана. Если на изображении задача, ошибка или текст — помоги с ответом. Отвечай на русском языке.',
        ),
      });
    });

    addBtn('copy', t('Copy', 'Копировать'), () => {
      void (async () => {
        try {
          const blob = await dataUrlToBlob(cropDataUrl);
          if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
            throw new Error(
              t(
                'Image clipboard copy requires an HTTPS page',
                'Копирование картинок доступно только на HTTPS-сайтах',
              ),
            );
          }
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          this.close();
          host.toast(t('Screenshot copied to clipboard', 'Скриншот скопирован в буфер'), 'success');
        } catch (err) {
          host.toast(errorMessage(err), 'error');
        }
      })();
    });

    addBtn('download', 'PNG', () => {
      void (async () => {
        try {
          const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
          await sendToBackground('image:download', {
            url: cropDataUrl,
            filename: `brave-snip-${stamp}.png`,
          });
          this.close();
          host.toast(t('Screenshot saved', 'Скриншот сохранён'), 'success');
        } catch (err) {
          host.toast(errorMessage(err), 'error');
        }
      })();
    });

    addBtn('close', '', () => this.close());

    host.layer.appendChild(bar);
    this.actionBar = bar;

    const w = bar.offsetWidth || 430;
    const h = bar.offsetHeight || 44;
    const pos = clampToViewport(rect.x + rect.width / 2 - w / 2, rect.y + rect.height + 10, w, h);
    bar.style.left = `${pos.left}px`;
    bar.style.top = `${pos.top}px`;
    requestAnimationFrame(() => {
      bar.dataset.open = 'true';
    });
  }

  close(): void {
    this.backdrop?.remove();
    this.backdrop = null;
    this.actionBar?.remove();
    this.actionBar = null;
  }

  destroy(): void {
    this.close();
    chrome.runtime.onMessage.removeListener(this.onRuntimeMessage);
    window.removeEventListener('keydown', this.onKeyDown, true);
  }
}
