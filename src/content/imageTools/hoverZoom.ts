import { t } from '@/utils/i18n';
import { getTahoeHost } from '../ui/host';
import { detectImageAtPoint, type DetectedImage } from './detector';

/**
 * Upgrades common thumbnail URLs (e.g. YouTube `hqdefault` / `mqdefault`)
 * to high-resolution originals with automatic fallback on load error.
 */
function upgradeThumbnailUrl(url: string): string {
  if (/i\.ytimg\.com\/vi\/[^/]+\/(hq|mq|sd|default|hq720)\.(jpg|webp)/i.test(url)) {
    return url.replace(/\/(hq|mq|sd|default|hq720)\.(jpg|webp)(\?.*)?$/i, '/maxresdefault.jpg');
  }
  return url;
}

/**
 * Hover Zoom preview: hold `Shift` while hovering over any thumbnail or image
 * to display the full-resolution image in a floating macOS Liquid Glass frame.
 */
export class HoverZoomController {
  private enabled: boolean;
  private shiftHeld = false;
  private lastX = -1;
  private lastY = -1;
  private activeUrl = '';
  private card: HTMLDivElement | null = null;
  private imgEl: HTMLImageElement | null = null;
  private metaEl: HTMLSpanElement | null = null;

  private readonly onKeyDown: (e: KeyboardEvent) => void;
  private readonly onKeyUp: (e: KeyboardEvent) => void;
  private readonly onPointerMove: (e: PointerEvent) => void;
  private readonly onBlur: () => void;

  constructor(enabled: boolean) {
    this.enabled = enabled;

    this.onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Shift' || this.shiftHeld) return;
      this.shiftHeld = true;
      if (this.enabled && this.lastX >= 0) this.refreshAtPointer();
    };

    this.onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Shift') return;
      this.shiftHeld = false;
      this.hide();
    };

    this.onPointerMove = (e: PointerEvent) => {
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.shiftHeld = e.shiftKey;
      if (!this.enabled || !this.shiftHeld) {
        if (this.card) this.hide();
        return;
      }
      this.refreshAtPointer();
    };

    this.onBlur = () => {
      this.shiftHeld = false;
      this.hide();
    };

    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    document.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('blur', this.onBlur);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.hide();
  }

  private refreshAtPointer(): void {
    const detected = detectImageAtPoint(this.lastX, this.lastY, 48);
    if (!detected) {
      this.hide();
      return;
    }
    this.show(detected);
  }

  private ensureCard(): HTMLDivElement {
    if (this.card) return this.card;
    const host = getTahoeHost();
    const card = document.createElement('div');
    card.className = 'bp-glass bp-glass-popover bp-zoom-card bp-animated';

    const img = document.createElement('img');
    img.className = 'bp-zoom-img';
    img.alt = '';
    img.referrerPolicy = 'no-referrer';

    const metaRow = document.createElement('div');
    metaRow.className = 'bp-zoom-meta';
    const meta = document.createElement('span');
    meta.textContent = t('Loading…', 'Загрузка…');
    const hint = document.createElement('span');
    hint.textContent = t('Release Shift to close', 'Отпустите Shift для закрытия');
    metaRow.append(meta, hint);

    card.append(img, metaRow);
    host.layer.appendChild(card);

    this.card = card;
    this.imgEl = img;
    this.metaEl = meta;
    return card;
  }

  private positionCentered(card: HTMLDivElement): void {
    const w = card.offsetWidth || 420;
    const h = card.offsetHeight || 320;
    const left = Math.max(12, Math.round((window.innerWidth - w) / 2));
    const top = Math.max(12, Math.round((window.innerHeight - h) / 2));
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  private show(detected: DetectedImage): void {
    const card = this.ensureCard();
    const img = this.imgEl;
    const meta = this.metaEl;
    if (!img || !meta) return;

    if (this.activeUrl !== detected.url) {
      this.activeUrl = detected.url;
      const upgraded = upgradeThumbnailUrl(detected.url);
      let fellBack = false;
      meta.textContent = t('Loading original…', 'Загрузка оригинала…');

      img.onload = () => {
        // YouTube returns a 120x90 grey placeholder when maxresdefault doesn't exist
        if (!fellBack && upgraded !== detected.url && img.naturalWidth <= 120) {
          fellBack = true;
          img.src = detected.url;
          return;
        }
        meta.textContent = `${img.naturalWidth} × ${img.naturalHeight} px`;
        this.positionCentered(card);
      };
      img.onerror = () => {
        if (!fellBack && upgraded !== detected.url) {
          fellBack = true;
          img.src = detected.url;
        }
      };
      img.src = upgraded;
    }

    this.positionCentered(card);
    requestAnimationFrame(() => {
      if (this.card && this.shiftHeld) this.card.dataset.open = 'true';
    });
  }

  private hide(): void {
    this.activeUrl = '';
    if (!this.card) return;
    this.card.dataset.open = 'false';
  }

  destroy(): void {
    this.card?.remove();
    this.card = null;
    this.imgEl = null;
    this.metaEl = null;
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    document.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('blur', this.onBlur);
  }
}
