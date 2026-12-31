import { errorMessage, sendToBackground } from '@/shared/messages';
import type { ImageToolsSettings } from '@/storage/schema';
import { rafThrottle } from '@/utils/timing';
import { getTahoeHost } from '../ui/host';
import { createIcon, type IconName } from '../ui/icons';
import { positionInCorner } from '../ui/position';
import { copyImageToClipboard } from './copyImage';
import { prepareImageDownload } from './convertDownload';
import { detectImageAtPoint, readLocalImageAsDataUrl, type DetectedImage } from './detector';
import { HoverZoomController } from './hoverZoom';
import { OcrModal } from './ocrModal';

interface ActionDef {
  id: 'search' | 'download' | 'ocr' | 'copy';
  icon: IconName;
  label: string;
  enabled: (s: ImageToolsSettings) => boolean;
}

const ACTIONS: readonly ActionDef[] = [
  { id: 'search', icon: 'search', label: 'Поиск в Google Lens', enabled: (s) => s.search },
  { id: 'download', icon: 'download', label: 'Скачать изображение', enabled: (s) => s.download },
  { id: 'ocr', icon: 'ocr', label: 'Распознать текст (OCR)', enabled: (s) => s.ocr },
  { id: 'copy', icon: 'copyImage', label: 'Копировать изображение', enabled: (s) => s.copy },
];

/**
 * Hover floating toolbar for images (`<img>`, `<picture>`, CSS `background-image`).
 * Supports configurable appearance delay, hide delay, min size, size, opacity and corner.
 */
export class ImageToolsController {
  private settings: ImageToolsSettings;
  private toolbar: HTMLDivElement | null = null;
  private current: DetectedImage | null = null;
  private pending: DetectedImage | null = null;
  private pointerInsideToolbar = false;
  private showTimer: number | undefined;
  private hideTimer: number | undefined;
  private readonly ocrModal = new OcrModal();
  private readonly hoverZoom: HoverZoomController;

  private readonly onPointerMove: (event: PointerEvent) => void;
  private readonly onViewportChange: () => void;
  private readonly onPointerLeaveWindow: () => void;

  constructor(settings: ImageToolsSettings) {
    this.settings = settings;
    this.hoverZoom = new HoverZoomController(settings.hoverZoom);

    this.onPointerMove = rafThrottle((event: PointerEvent) => {
      if (!this.settings.enabled || !this.hasAnyAction()) return;
      const host = getTahoeHost();
      if (host.containsEvent(event)) {
        this.cancelHide();
        return;
      }

      const detected = detectImageAtPoint(event.clientX, event.clientY, this.settings.minSize);
      if (detected) {
        this.cancelHide();
        this.handleHoverImage(detected);
      } else {
        this.cancelShow();
        if (this.current && !this.pointerInsideToolbar) {
          this.scheduleHide();
        }
      }
    });

    this.onViewportChange = rafThrottle(() => {
      if (!this.current || !this.toolbar) return;
      if (!this.current.element.isConnected) {
        this.hide();
        return;
      }
      const rect = this.current.element.getBoundingClientRect();
      if (rect.width < this.settings.minSize || rect.height < this.settings.minSize) {
        this.hide();
        return;
      }
      this.current = { ...this.current, rect };
      this.positionToolbar();
    });

    this.onPointerLeaveWindow = () => {
      this.cancelShow();
      if (!this.pointerInsideToolbar) this.scheduleHide();
    };

    document.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.addEventListener('mouseleave', this.onPointerLeaveWindow, { passive: true });
    window.addEventListener('scroll', this.onViewportChange, { passive: true, capture: true });
    window.addEventListener('resize', this.onViewportChange, { passive: true });
  }

  getOcrModal(): OcrModal {
    return this.ocrModal;
  }

  updateSettings(settings: ImageToolsSettings): void {
    this.settings = settings;
    this.hoverZoom.setEnabled(settings.hoverZoom);
    if (!settings.enabled || !this.hasAnyAction()) {
      this.hide();
      return;
    }
    if (this.toolbar && this.current) {
      this.rebuildButtons();
      this.applyToolbarStyle();
      this.positionToolbar();
    }
  }

  private hasAnyAction(): boolean {
    return ACTIONS.some((a) => a.enabled(this.settings));
  }

  private handleHoverImage(detected: DetectedImage): void {
    // Already showing for this exact image — just keep rect fresh.
    if (this.current?.element === detected.element && this.toolbar?.dataset.open === 'true') {
      this.current = detected;
      this.positionToolbar();
      return;
    }

    const delay = Math.max(0, Math.min(1000, this.settings.hoverDelay));
    if (delay === 0) {
      this.cancelShow();
      this.show(detected);
      return;
    }

    // Keep latest coordinates while waiting for the same image's hover delay.
    if (this.pending?.element === detected.element && this.showTimer !== undefined) {
      this.pending = detected;
      return;
    }

    this.cancelShow();
    this.pending = detected;
    this.showTimer = window.setTimeout(() => {
      this.showTimer = undefined;
      const target = this.pending;
      this.pending = null;
      if (target && target.element.isConnected) {
        const rect = target.element.getBoundingClientRect();
        this.show({ ...target, rect });
      }
    }, delay);
  }

  private ensureToolbar(): HTMLDivElement {
    if (this.toolbar) return this.toolbar;

    const host = getTahoeHost();
    const el = document.createElement('div');
    el.className = 'bp-glass bp-toolbar bp-animated';
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', 'Инструменты изображения');

    el.addEventListener('pointerenter', () => {
      this.pointerInsideToolbar = true;
      this.cancelHide();
    });
    el.addEventListener('pointerleave', () => {
      this.pointerInsideToolbar = false;
      this.scheduleHide();
    });
    el.addEventListener('click', (event) => {
      event.stopPropagation();
    });

    this.toolbar = el;
    this.rebuildButtons();
    this.applyToolbarStyle();
    host.layer.appendChild(el);
    return el;
  }

  private rebuildButtons(): void {
    const toolbar = this.toolbar;
    if (!toolbar) return;
    toolbar.textContent = '';

    const iconSize = this.settings.size === 'small' ? 16 : this.settings.size === 'large' ? 20 : 18;
    for (const action of ACTIONS) {
      if (!action.enabled(this.settings)) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bp-icon-btn';
      btn.dataset.action = action.id;
      btn.setAttribute('aria-label', action.label);
      btn.title = action.label;
      btn.appendChild(createIcon(action.icon, iconSize));
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        void this.runAction(action.id, btn, action.icon, iconSize);
      });
      toolbar.appendChild(btn);
    }
  }

  private applyToolbarStyle(): void {
    if (!this.toolbar) return;
    this.toolbar.dataset.size = this.settings.size;
    const opacity = Math.min(100, Math.max(40, this.settings.opacity)) / 100;
    this.toolbar.style.setProperty('--bp-panel-opacity', String(opacity));
  }

  private show(detected: DetectedImage): void {
    const sameElement = this.current?.element === detected.element;
    this.current = detected;

    const toolbar = this.ensureToolbar();
    this.applyToolbarStyle();
    if (toolbar.childElementCount === 0) this.rebuildButtons();
    this.positionToolbar();

    if (!sameElement || toolbar.dataset.open !== 'true') {
      requestAnimationFrame(() => {
        if (this.current && this.toolbar) this.toolbar.dataset.open = 'true';
      });
    }
  }

  private positionToolbar(): void {
    if (!this.toolbar || !this.current) return;
    const width = this.toolbar.offsetWidth || 152;
    const height = this.toolbar.offsetHeight || 44;
    const pos = positionInCorner(this.current.rect, width, height, this.settings.position, 10);
    this.toolbar.style.left = `${pos.left}px`;
    this.toolbar.style.top = `${pos.top}px`;
  }

  private async runAction(
    action: ActionDef['id'],
    button: HTMLButtonElement,
    originalIcon: IconName,
    iconSize: number,
  ): Promise<void> {
    const target = this.current;
    if (!target) return;

    const setIcon = (name: IconName) => {
      button.textContent = '';
      button.appendChild(createIcon(name, iconSize));
    };

    const flashSuccess = () => {
      button.dataset.success = 'true';
      setIcon('check');
      window.setTimeout(() => {
        if (!button.isConnected) return;
        delete button.dataset.success;
        setIcon(originalIcon);
      }, 1400);
    };

    try {
      switch (action) {
        case 'search': {
          setIcon('spinner');
          const dataUrl = await readLocalImageAsDataUrl(target);
          await sendToBackground('image:lens', dataUrl ? { dataUrl } : { url: target.url });
          setIcon(originalIcon);
          break;
        }
        case 'download': {
          setIcon('spinner');
          const prepared = await prepareImageDownload(target, this.settings.downloadFormat);
          await sendToBackground('image:download', prepared);
          flashSuccess();
          const fmtTag =
            this.settings.downloadFormat === 'original'
              ? ''
              : ` (${this.settings.downloadFormat.toUpperCase()})`;
          getTahoeHost().toast(`Изображение загружается${fmtTag}`, 'success');
          break;
        }
        case 'ocr': {
          void this.ocrModal.recognize(target);
          break;
        }
        case 'copy': {
          setIcon('spinner');
          await copyImageToClipboard(target);
          flashSuccess();
          getTahoeHost().toast('Изображение скопировано в буфер', 'success');
          break;
        }
      }
    } catch (error) {
      setIcon(originalIcon);
      getTahoeHost().toast(errorMessage(error), 'error');
    }
  }

  private cancelShow(): void {
    this.pending = null;
    if (this.showTimer !== undefined) {
      window.clearTimeout(this.showTimer);
      this.showTimer = undefined;
    }
  }

  private scheduleHide(): void {
    this.cancelHide();
    const delay = Math.max(0, Math.min(1500, this.settings.hideDelay));
    if (delay === 0) {
      this.hide();
      return;
    }
    this.hideTimer = window.setTimeout(() => this.hide(), delay);
  }

  private cancelHide(): void {
    if (this.hideTimer !== undefined) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = undefined;
    }
  }

  private hide(): void {
    this.cancelShow();
    this.cancelHide();
    this.current = null;
    if (this.toolbar) this.toolbar.dataset.open = 'false';
  }

  destroy(): void {
    this.hide();
    this.toolbar?.remove();
    this.toolbar = null;
    this.ocrModal.destroy();
    this.hoverZoom.destroy();
    document.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('mouseleave', this.onPointerLeaveWindow);
    window.removeEventListener('scroll', this.onViewportChange, true);
    window.removeEventListener('resize', this.onViewportChange);
  }
}
