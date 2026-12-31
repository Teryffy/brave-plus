import { t } from '@/utils/i18n';
import { copyTextToClipboard } from '../ui/clipboard';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { clampToViewport } from '../ui/position';

interface WifiPayload {
  ssid: string;
  password: string;
  security: string;
}

function parseSafeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function unescapeWifiValue(val: string): string {
  return val.replace(/\\([\\;,:"])/g, '$1');
}

function parseWifiQr(raw: string): WifiPayload | null {
  if (!raw.startsWith('WIFI:')) return null;
  const body = raw.slice(5);
  const fields: Record<string, string> = {};
  let key = '';
  let val = '';
  let inVal = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    if (ch === '\\' && i + 1 < body.length) {
      val += '\\' + body[i + 1]!;
      i++;
      continue;
    }
    if (!inVal && ch === ':') {
      inVal = true;
      continue;
    }
    if (inVal && ch === ';') {
      if (key) fields[key.toUpperCase()] = unescapeWifiValue(val);
      key = '';
      val = '';
      inVal = false;
      continue;
    }
    if (inVal) val += ch;
    else key += ch;
  }
  const ssid = fields.S ?? '';
  if (!ssid) return null;
  return {
    ssid,
    password: fields.P ?? '',
    security: fields.T ?? 'WPA',
  };
}

/**
 * Floating Liquid Glass QR Code result modal triggered only when the user
 * clicks the "Сканировать QR" button that appears after hovering a QR image.
 */
export class QrModal {
  private modal: HTMLDivElement | null = null;
  private readonly onKeyDown: (e: KeyboardEvent) => void;
  private readonly onPointerDown: (e: PointerEvent) => void;

  constructor() {
    this.onKeyDown = (e) => {
      if (e.key === 'Escape' && this.modal) this.close();
    };
    this.onPointerDown = (e) => {
      if (!this.modal) return;
      const path = e.composedPath();
      if (!path.includes(this.modal)) this.close();
    };
  }

  open(payload: string, anchorRect: DOMRect): void {
    this.close();
    const host = getTahoeHost();

    const safeUrl = parseSafeHttpUrl(payload);
    const wifi = safeUrl ? null : parseWifiQr(payload);
    const kindLabel = safeUrl ? t('Link', 'Ссылка') : wifi ? 'Wi-Fi' : t('Text', 'Текст');

    const modal = document.createElement('div');
    modal.className = 'bp-glass bp-qr-modal bp-animated';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('QR code scan result', 'Результат сканирования QR-кода'));
    modal.addEventListener('click', (e) => e.stopPropagation());

    // Header
    const header = document.createElement('div');
    header.className = 'bp-popover-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'bp-popover-title';
    titleWrap.append(createIcon('qr', 16), document.createTextNode(t('QR Code', 'QR-код')));

    const badge = document.createElement('span');
    badge.className = 'bp-badge';
    badge.textContent = kindLabel;
    titleWrap.appendChild(badge);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bp-mini-btn';
    closeBtn.title = t('Close (Esc)', 'Закрыть (Esc)');
    closeBtn.setAttribute('aria-label', t('Close', 'Закрыть'));
    closeBtn.appendChild(createIcon('close', 14));
    closeBtn.addEventListener('click', () => this.close());

    header.append(titleWrap, closeBtn);
    modal.appendChild(header);

    // Content body
    const body = document.createElement('div');
    body.className = 'bp-qr-body';

    if (wifi) {
      const ssidLine = document.createElement('div');
      ssidLine.className = 'bp-qr-kv';
      ssidLine.textContent = `${t('Network', 'Сеть')}: ${wifi.ssid} (${wifi.security})`;
      body.appendChild(ssidLine);
      if (wifi.password) {
        const passLine = document.createElement('div');
        passLine.className = 'bp-qr-kv';
        passLine.textContent = `${t('Password', 'Пароль')}: ${wifi.password}`;
        body.appendChild(passLine);
      }
    } else {
      body.textContent = payload;
    }
    modal.appendChild(body);

    // Footer actions
    const actions = document.createElement('div');
    actions.className = 'bp-qr-actions';

    if (safeUrl) {
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'bp-btn-primary';
      openBtn.append(
        createIcon('external', 14),
        document.createTextNode(t('Open link', 'Открыть ссылку')),
      );
      openBtn.addEventListener('click', () => {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
        this.close();
      });
      actions.appendChild(openBtn);
    }

    if (wifi?.password) {
      const copyPassBtn = document.createElement('button');
      copyPassBtn.type = 'button';
      copyPassBtn.className = 'bp-btn-primary';
      copyPassBtn.append(
        createIcon('copy', 14),
        document.createTextNode(t('Copy password', 'Копировать пароль')),
      );
      copyPassBtn.addEventListener('click', () => {
        void copyTextToClipboard(wifi.password).then(() => {
          getTahoeHost().toast(t('Wi-Fi password copied', 'Пароль Wi-Fi скопирован'), 'success');
          this.close();
        });
      });
      actions.appendChild(copyPassBtn);
    }

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = safeUrl || wifi?.password ? 'bp-btn-ghost' : 'bp-btn-primary';
    copyBtn.append(createIcon('copy', 14), document.createTextNode(t('Copy', 'Копировать')));
    copyBtn.addEventListener('click', () => {
      void copyTextToClipboard(payload).then(() => {
        getTahoeHost().toast(
          t('QR code content copied', 'Содержимое QR-кода скопировано'),
          'success',
        );
        this.close();
      });
    });
    actions.appendChild(copyBtn);

    modal.appendChild(actions);
    host.layer.appendChild(modal);
    this.modal = modal;

    const width = modal.offsetWidth || 340;
    const height = modal.offsetHeight || 156;
    const pos = clampToViewport(
      anchorRect.left + anchorRect.width / 2 - width / 2,
      anchorRect.bottom + 10,
      width,
      height,
    );
    modal.style.left = `${pos.left}px`;
    modal.style.top = `${pos.top}px`;

    requestAnimationFrame(() => {
      if (this.modal) this.modal.dataset.open = 'true';
    });

    document.addEventListener('keydown', this.onKeyDown, true);
    document.addEventListener('pointerdown', this.onPointerDown, true);
  }

  close(): void {
    document.removeEventListener('keydown', this.onKeyDown, true);
    document.removeEventListener('pointerdown', this.onPointerDown, true);
    this.modal?.remove();
    this.modal = null;
  }

  destroy(): void {
    this.close();
  }
}
