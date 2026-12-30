import { DEFAULT_SETTINGS, type AppearanceSettings } from '@/storage/schema';
import { createIcon } from './icons';
import { TAHOE_SHADOW_CSS } from './styles';

const HOST_TAG = 'brave-plus-root';

export type ToastTone = 'info' | 'success' | 'error';

export class TahoeHost {
  readonly host: HTMLElement;
  readonly shadow: ShadowRoot;
  readonly layer: HTMLDivElement;
  private readonly toastStack: HTMLDivElement;
  private readonly mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  private appearance: AppearanceSettings = structuredClone(DEFAULT_SETTINGS.appearance);

  constructor() {
    this.host = document.createElement(HOST_TAG);
    this.host.setAttribute('data-brave-plus', 'true');
    // Reset host styles in case the site styles custom elements globally.
    this.host.style.cssText =
      'all:initial;position:fixed;inset:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:2147483647;';

    this.shadow = this.host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = TAHOE_SHADOW_CSS;
    this.shadow.appendChild(style);

    this.layer = document.createElement('div');
    this.layer.className = 'bp-layer';
    this.shadow.appendChild(this.layer);

    this.toastStack = document.createElement('div');
    this.toastStack.className = 'bp-toast-stack';
    this.layer.appendChild(this.toastStack);

    this.mount();
    this.mediaQuery.addEventListener('change', () => this.applyAppearance(this.appearance));
  }

  /** Re-attaches the host if a SPA framework replaces `document.documentElement` children. */
  mount(): void {
    const parent = document.documentElement || document.body;
    if (parent && !this.host.isConnected) parent.appendChild(this.host);
  }

  applyAppearance(appearance: AppearanceSettings): void {
    this.appearance = appearance;
    const resolved =
      appearance.theme === 'system'
        ? this.mediaQuery.matches
          ? 'dark'
          : 'light'
        : appearance.theme;
    this.host.setAttribute('data-resolved-theme', resolved);
    this.host.setAttribute('data-preset', appearance.preset);
    this.host.setAttribute('data-accent', appearance.accent);
    this.host.setAttribute('data-radius', appearance.radiusScale);
    this.host.setAttribute('data-animations', String(appearance.animations));
    const blurPx =
      appearance.preset === 'retro' || appearance.preset === 'oled-noir'
        ? 0
        : Math.max(0, Math.min(40, appearance.blurStrength));
    this.host.style.setProperty('--bp-blur', `${blurPx}px`);
    this.host.style.setProperty(
      '--bp-font-scale',
      String(Math.max(0.85, Math.min(1.2, appearance.fontScale / 100))),
    );
  }

  /** Returns true when a DOM event originated inside Brave+'s own UI. */
  containsEvent(event: Event): boolean {
    return event.composedPath().includes(this.host);
  }

  toast(message: string, tone: ToastTone = 'info', durationMs = 2400): void {
    if (!this.appearance.showToasts && tone !== 'error') return;
    this.mount();
    const el = document.createElement('div');
    el.className = 'bp-glass bp-toast bp-animated';
    el.dataset.tone = tone;

    if (tone === 'success' || tone === 'error') {
      const badge = document.createElement('span');
      badge.className = 'bp-toast-icon';
      badge.appendChild(createIcon(tone === 'success' ? 'check' : 'close', 16, 2.2));
      el.appendChild(badge);
    }
    const label = document.createElement('span');
    label.textContent = message;
    el.appendChild(label);
    this.toastStack.appendChild(el);

    requestAnimationFrame(() => {
      el.dataset.open = 'true';
    });

    window.setTimeout(() => {
      el.dataset.open = 'false';
      window.setTimeout(() => el.remove(), 180);
    }, durationMs);
  }
}

let instance: TahoeHost | null = null;

export function getTahoeHost(): TahoeHost {
  instance ??= new TahoeHost();
  instance.mount();
  return instance;
}
