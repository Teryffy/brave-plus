import { sendToBackground, type SmartSearchSuggestionPayload } from '@/shared/messages';
import type { SearchSettings } from '@/storage/schema';
import { t } from '@/utils/i18n';
import { debounce } from '@/utils/timing';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { positionAroundRect } from '../ui/position';

interface SearchPageConfig {
  host: RegExp;
  inputSelector: string;
  buildSearchUrl: (query: string) => string;
}

const SEARCH_PAGES: readonly SearchPageConfig[] = [
  {
    host: /(^|\.)google\.[a-z.]+$/,
    inputSelector: 'textarea[name="q"], input[name="q"]',
    buildSearchUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}&bp_raw=1`,
  },
  {
    host: /^search\.brave\.com$/,
    inputSelector: 'input#searchbox, input[name="q"]',
    buildSearchUrl: (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}&bp_raw=1`,
  },
  {
    host: /(^|\.)(yandex\.[a-z.]+|ya\.ru)$/,
    inputSelector: 'input[name="text"], textarea[name="text"]',
    buildSearchUrl: (q) => `https://yandex.ru/search/?text=${encodeURIComponent(q)}&bp_raw=1`,
  },
  {
    host: /(^|\.)bing\.com$/,
    inputSelector: 'input[name="q"], textarea[name="q"]',
    buildSearchUrl: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}&bp_raw=1`,
  },
  {
    host: /(^|\.)duckduckgo\.com$/,
    inputSelector: 'input[name="q"]',
    buildSearchUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}&bp_raw=1`,
  },
];

/**
 * Floating Smart Search helper on Google, Brave Search, Yandex, Bing and DuckDuckGo.
 * While typing Russian or wrong-layout text (e.g. `пщщпду`), displays:
 *  - Matching websites ranked by the user's personal browsing popularity
 *  - Layout-switched query chip
 *  - Auto-translated English query with 1-click search
 */
export class SearchHelperController {
  private settings: SearchSettings;
  private readonly pageConfig: SearchPageConfig | null;
  private bar: HTMLDivElement | null = null;
  private activeInput: HTMLInputElement | HTMLTextAreaElement | null = null;
  private requestToken = 0;
  private dismissedQuery = '';
  private readonly scheduleSuggest: ReturnType<typeof debounce<[string, boolean]>>;

  private readonly onInput: (event: Event) => void;
  private readonly onFocusIn: (event: FocusEvent) => void;
  private readonly onKeyDown: (event: KeyboardEvent) => void;
  private readonly onPointerDown: (event: PointerEvent) => void;

  constructor(settings: SearchSettings) {
    this.settings = settings;
    this.pageConfig = SEARCH_PAGES.find((p) => p.host.test(window.location.hostname)) ?? null;
    this.scheduleSuggest = debounce((query: string, translate: boolean) => {
      void this.querySuggestions(query, translate);
    }, 240);

    this.onInput = (event: Event) => {
      if (!this.isEnabled()) return;
      const input = this.matchSearchInput(event.target);
      if (!input) return;
      this.activeInput = input;
      const val = input.value.trim();
      this.dismissedQuery = '';
      if (val.length < 2) {
        this.hide();
        return;
      }
      this.scheduleSuggest(val, true);
    };

    this.onFocusIn = (event: FocusEvent) => {
      if (!this.isEnabled()) return;
      const input = this.matchSearchInput(event.target);
      if (!input) return;
      this.activeInput = input;
      const val = input.value.trim();
      if (val.length >= 2 && val !== this.dismissedQuery) {
        this.scheduleSuggest(val, true);
      }
    };

    this.onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.bar) {
        this.dismissedQuery = this.activeInput?.value.trim() ?? '';
        this.hide();
      }
    };

    this.onPointerDown = (event: PointerEvent) => {
      if (!this.bar) return;
      if (getTahoeHost().containsEvent(event)) return;
      if (this.activeInput && event.target === this.activeInput) return;
      this.hide();
    };

    if (this.pageConfig) {
      document.addEventListener('input', this.onInput, true);
      document.addEventListener('focusin', this.onFocusIn, true);
      window.addEventListener('keydown', this.onKeyDown);
      document.addEventListener('pointerdown', this.onPointerDown, true);
    }
  }

  updateSettings(settings: SearchSettings): void {
    this.settings = settings;
    if (!this.isEnabled()) this.hide();
  }

  private isEnabled(): boolean {
    return this.pageConfig !== null && this.settings.searchPageHelper;
  }

  private matchSearchInput(
    target: EventTarget | null,
  ): HTMLInputElement | HTMLTextAreaElement | null {
    if (!this.pageConfig) return null;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return null;
    return target.matches(this.pageConfig.inputSelector) ? target : null;
  }

  private async querySuggestions(query: string, includeTranslation: boolean): Promise<void> {
    if (!this.isEnabled() || !this.activeInput) return;
    const token = ++this.requestToken;
    try {
      const data = await sendToBackground('search:suggest', { query, includeTranslation });
      if (token !== this.requestToken || !this.isEnabled()) return;
      if (query !== this.activeInput.value.trim()) return;
      this.render(data);
    } catch {
      /* ignore transient background errors */
    }
  }

  private render(data: SmartSearchSuggestionPayload): void {
    if (!this.activeInput || !this.pageConfig) return;
    const hasContent =
      data.sites.length > 0 || data.switchedQuery !== null || data.translation !== null;
    if (!hasContent) {
      this.hide();
      return;
    }

    const host = getTahoeHost();
    if (!this.bar) {
      const el = document.createElement('div');
      el.className = 'bp-glass bp-glass-popover bp-search-helper bp-animated';
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', t('Brave+ Smart Search', 'Умный поиск Brave+'));
      this.bar = el;
      host.layer.appendChild(el);
    }

    const bar = this.bar;
    bar.textContent = '';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bp-mini-btn bp-search-close';
    closeBtn.setAttribute('aria-label', t('Hide suggestions', 'Скрыть подсказки'));
    closeBtn.appendChild(createIcon('close', 14));
    closeBtn.addEventListener('click', () => {
      this.dismissedQuery = this.activeInput?.value.trim() ?? '';
      this.hide();
    });

    if (data.sites.length > 0 || data.switchedQuery) {
      const row = document.createElement('div');
      row.className = 'bp-search-row';

      const label = document.createElement('span');
      label.className = 'bp-search-label';
      label.textContent = t('Sites:', 'Сайты:');
      row.appendChild(label);

      data.sites.slice(0, 4).forEach((site, idx) => {
        const link = document.createElement('a');
        link.className =
          idx === 0 && data.redirectUrl
            ? 'bp-search-pill bp-search-pill-primary'
            : 'bp-search-pill';
        link.href = site.url;
        link.textContent = site.host;
        row.appendChild(link);
      });

      if (data.switchedQuery && !data.redirectUrl) {
        const sw = document.createElement('a');
        sw.className = 'bp-search-pill';
        sw.href = this.pageConfig.buildSearchUrl(data.switchedQuery);
        sw.append(createIcon('search', 13), document.createTextNode(data.switchedQuery));
        row.appendChild(sw);
      }

      row.appendChild(closeBtn);
      bar.appendChild(row);
    }

    if (data.translation) {
      const row = document.createElement('div');
      row.className = 'bp-search-row';

      const label = document.createElement('span');
      label.className = 'bp-search-label';
      label.textContent = t('Translation:', 'Перевод:');
      row.appendChild(label);

      const transBtn = document.createElement('a');
      transBtn.className = 'bp-search-pill';
      transBtn.href = this.pageConfig.buildSearchUrl(data.translation.text);
      transBtn.append(createIcon('translate', 13), document.createTextNode(data.translation.text));
      row.appendChild(transBtn);

      if (!closeBtn.isConnected) row.appendChild(closeBtn);
      bar.appendChild(row);
    }

    const inputRect = this.activeInput.getBoundingClientRect();
    const width = bar.offsetWidth || 440;
    const height = bar.offsetHeight || 56;
    const pos = positionAroundRect(inputRect, width, height, 8, 'above');
    bar.style.left = `${pos.left}px`;
    bar.style.top = `${pos.top}px`;

    requestAnimationFrame(() => {
      if (this.bar === bar) bar.dataset.open = 'true';
    });
  }

  private hide(): void {
    this.requestToken++;
    if (!this.bar) return;
    this.bar.dataset.open = 'false';
  }

  destroy(): void {
    this.scheduleSuggest.cancel();
    this.bar?.remove();
    this.bar = null;
    if (this.pageConfig) {
      document.removeEventListener('input', this.onInput, true);
      document.removeEventListener('focusin', this.onFocusIn, true);
      window.removeEventListener('keydown', this.onKeyDown);
      document.removeEventListener('pointerdown', this.onPointerDown, true);
    }
  }
}
