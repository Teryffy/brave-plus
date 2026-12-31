import { errorMessage, sendToBackground } from '@/shared/messages';
import type { ImageToolsSettings } from '@/storage/schema';
import { t } from '@/utils/i18n';
import { rafThrottle } from '@/utils/timing';
import { getTahoeHost } from '../ui/host';
import { createIcon, type IconName } from '../ui/icons';
import { positionInCorner } from '../ui/position';
import { copyImageToClipboard } from './copyImage';
import { prepareImageDownload } from './convertDownload';
import { detectImageAtPoint, readLocalImageAsDataUrl, type DetectedImage } from './detector';
import { HoverZoomController } from './hoverZoom';
import { OcrModal } from './ocrModal';
import { QrModal } from './qrModal';

interface ActionDef {
  id: 'search' | 'download' | 'ocr' | 'copy';
  icon: IconName;
  label: () => string;
  enabled: (s: ImageToolsSettings) => boolean;
}

const ACTIONS: readonly ActionDef[] = [
  {
    id: 'search',
    icon: 'search',
    label: () => t('Search with Google Lens', 'Поиск в Google Lens'),
    enabled: (s) => s.search,
  },
  {
    id: 'download',
    icon: 'download',
    label: () => t('Download image', 'Скачать изображение'),
    enabled: (s) => s.download,
  },
  {
    id: 'ocr',
    icon: 'ocr',
    label: () => t('Recognize text (OCR)', 'Распознать текст (OCR)'),
    enabled: (s) => s.ocr,
  },
  {
    id: 'copy',
    icon: 'copyImage',
    label: () => t('Copy image', 'Копировать изображение'),
    enabled: (s) => s.copy,
  },
];

const QR_HOVER_DELAY_MS = 1000;
const QR_CACHE_LIMIT = 64;

/**
 * Hover floating toolbar for images (`<img>`, `<picture>`, CSS `background-image`).
 * Supports configurable appearance delay, hide delay, min size, size, opacity, corner,
 * and an automatic 1-second hover QR detector that reveals a "Сканировать QR" pill
 * ONLY when the hovered image actually contains a QR code.
 */
export class ImageToolsController {
  private settings: ImageToolsSettings;
  private toolbar: HTMLDivElement | null = null;
  private current: DetectedImage | null = null;
  private pending: DetectedImage | null = null;
  private pointerInsideToolbar = false;
  private showTimer: number | undefined;
  private hideTimer: number | undefined;

  // 1-second hover QR detection state
  private qrTimer: number | undefined;
  private qrHoverTarget: DetectedImage | null = null;
  private qrScanGen = 0;
  private activeQrPayload: string | null = null;
  private qrDivider: HTMLSpanElement | null = null;
  private qrBtn: HTMLButtonElement | null = null;
  private readonly qrCache = new Map<string, string | null>();

  private readonly ocrModal = new OcrModal();
  private readonly qrModal = new QrModal();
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
        this.cancelQrWatch();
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
      this.cancelQrWatch();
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
    if (!settings.qrScanner) {
      this.cancelQrWatch();
      this.clearQrButton();
    }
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

  private hasStandardAction(): boolean {
    return ACTIONS.some((a) => a.enabled(this.settings));
  }

  private hasAnyAction(): boolean {
    return this.hasStandardAction() || this.settings.qrScanner;
  }

  private handleHoverImage(detected: DetectedImage): void {
    // Track 1-second QR hover independently of normal toolbar delay
    if (this.settings.qrScanner) {
      this.scheduleQrWatch(detected);
    }

    if (!this.hasStandardAction()) {
      // QR-only mode: keep rect updated if QR pill is already visible for this image
      if (this.current?.element === detected.element && this.toolbar?.dataset.open === 'true') {
        this.current = detected;
        this.positionToolbar();
      }
      return;
    }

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

  private scheduleQrWatch(detected: DetectedImage): void {
    // Already hovering & tracking this exact image element — just refresh rect
    if (this.qrHoverTarget?.element === detected.element) {
      this.qrHoverTarget = detected;
      return;
    }

    this.cancelQrWatch();
    this.clearQrButton();
    this.qrHoverTarget = detected;
    const gen = ++this.qrScanGen;

    this.qrTimer = window.setTimeout(() => {
      this.qrTimer = undefined;
      const target = this.qrHoverTarget;
      if (!target || !target.element.isConnected || gen !== this.qrScanGen) return;
      void this.probeQrForTarget(target, gen);
    }, QR_HOVER_DELAY_MS);
  }

  private async probeQrForTarget(target: DetectedImage, gen: number): Promise<void> {
    const cacheKey = target.url;
    let payload: string | null;

    if (this.qrCache.has(cacheKey)) {
      payload = this.qrCache.get(cacheKey) ?? null;
    } else {
      try {
        const localDataUrl = await readLocalImageAsDataUrl(target);
        if (gen !== this.qrScanGen || !target.element.isConnected) return;
        payload = await sendToBackground(
          'image:qr',
          localDataUrl ? { dataUrl: localDataUrl } : { url: target.url },
        );
      } catch {
        payload = null;
      }

      if (this.qrCache.size >= QR_CACHE_LIMIT) {
        const oldest = this.qrCache.keys().next().value;
        if (oldest !== undefined) this.qrCache.delete(oldest);
      }
      this.qrCache.set(cacheKey, payload);
    }

    if (gen !== this.qrScanGen || !payload || !target.element.isConnected) return;
    if (
      this.qrHoverTarget?.element !== target.element &&
      this.current?.element !== target.element
    ) {
      return;
    }

    const freshRect = target.element.getBoundingClientRect();
    const freshTarget = { ...target, rect: freshRect };

    if (this.current?.element !== target.element || this.toolbar?.dataset.open !== 'true') {
      this.show(freshTarget);
    } else {
      this.current = freshTarget;
    }
    this.activeQrPayload = payload;
    this.renderQrButton();
    this.positionToolbar();
  }

  private ensureToolbar(): HTMLDivElement {
    if (this.toolbar) return this.toolbar;

    const host = getTahoeHost();
    const el = document.createElement('div');
    el.className = 'bp-glass bp-toolbar bp-animated';
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', t('Image tools', 'Инструменты изображения'));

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
    this.qrDivider = null;
    this.qrBtn = null;

    const iconSize = this.settings.size === 'small' ? 16 : this.settings.size === 'large' ? 20 : 18;
    for (const action of ACTIONS) {
      if (!action.enabled(this.settings)) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bp-icon-btn';
      btn.dataset.action = action.id;
      const label = action.label();
      btn.setAttribute('aria-label', label);
      btn.title = label;
      btn.appendChild(createIcon(action.icon, iconSize));
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        void this.runAction(action.id, btn, action.icon, iconSize);
      });
      toolbar.appendChild(btn);
    }

    if (this.activeQrPayload) {
      this.renderQrButton();
    }
  }

  private renderQrButton(): void {
    const toolbar = this.toolbar;
    if (!toolbar || !this.activeQrPayload) return;
    this.clearQrButton();

    if (toolbar.childElementCount > 0) {
      const divider = document.createElement('span');
      divider.className = 'bp-divider';
      toolbar.appendChild(divider);
      this.qrDivider = divider;
    }

    const iconSize = this.settings.size === 'small' ? 14 : this.settings.size === 'large' ? 17 : 15;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bp-qr-pill';
    btn.title = t(
      'QR code detected — click to view or copy',
      'Обнаружен QR-код — нажмите, чтобы открыть или скопировать',
    );
    btn.append(createIcon('qr', iconSize), document.createTextNode(t('Scan QR', 'Сканировать QR')));
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!this.activeQrPayload || !this.current) return;
      this.qrModal.open(this.activeQrPayload, this.current.rect);
    });
    toolbar.appendChild(btn);
    this.qrBtn = btn;
  }

  private clearQrButton(): void {
    this.qrDivider?.remove();
    this.qrDivider = null;
    this.qrBtn?.remove();
    this.qrBtn = null;
  }

  private applyToolbarStyle(): void {
    if (!this.toolbar) return;
    this.toolbar.dataset.size = this.settings.size;
    const opacity = Math.min(100, Math.max(40, this.settings.opacity)) / 100;
    this.toolbar.style.setProperty('--bp-panel-opacity', String(opacity));
  }

  private show(detected: DetectedImage): void {
    const sameElement = this.current?.element === detected.element;
    if (!sameElement) {
      this.activeQrPayload = null;
      this.clearQrButton();
    }
    this.current = detected;

    const toolbar = this.ensureToolbar();
    this.applyToolbarStyle();
    if (toolbar.childElementCount === 0 && (this.hasStandardAction() || this.activeQrPayload)) {
      this.rebuildButtons();
    }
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
          getTahoeHost().toast(
            `${t('Downloading image', 'Изображение загружается')}${fmtTag}`,
            'success',
          );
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
          getTahoeHost().toast(
            t('Image copied to clipboard', 'Изображение скопировано в буфер'),
            'success',
          );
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

  private cancelQrWatch(): void {
    this.qrHoverTarget = null;
    this.qrScanGen++;
    if (this.qrTimer !== undefined) {
      window.clearTimeout(this.qrTimer);
      this.qrTimer = undefined;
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
    this.cancelQrWatch();
    this.activeQrPayload = null;
    this.clearQrButton();
    this.current = null;
    if (this.toolbar) this.toolbar.dataset.open = 'false';
  }

  destroy(): void {
    this.hide();
    this.toolbar?.remove();
    this.toolbar = null;
    this.ocrModal.destroy();
    this.qrModal.destroy();
    this.hoverZoom.destroy();
    document.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('mouseleave', this.onPointerLeaveWindow);
    window.removeEventListener('scroll', this.onViewportChange, true);
    window.removeEventListener('resize', this.onViewportChange);
  }
}
