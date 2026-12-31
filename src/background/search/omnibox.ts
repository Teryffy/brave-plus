import { boostSite, getSiteIndex } from '@/services/search/siteIndex';
import { findLayoutRedirect, googleSearchUrl, matchSites } from '@/services/search/smartSearch';
import { translate } from '@/services/translate/translator';
import { getSettings } from '@/storage/settings';
import { createTranslator, type TranslateFn } from '@/utils/i18n';
import { switchLayout } from '@/utils/keyboardLayout';
import { browserLanguage } from '@/utils/language';

/**
 * Omnibox keyword mode: type `b` + Space in the address bar.
 * Suggests the user's most visited sites (also for text typed in the wrong
 * keyboard layout), a layout-fixed search and an inline translation.
 */
const SEARCH_PREFIX = 'search:';
const TRANSLATION_DELAY_MS = 180;
const TRANSLATION_TIMEOUT_MS = 900;

const escapeXml = (text: string) =>
  text.replace(
    /[<>&'"]/g,
    (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[ch]!,
  );

function highlight(host: string, matched: string): string {
  const index = host.indexOf(matched);
  if (index < 0 || !matched) return escapeXml(host);
  return (
    escapeXml(host.slice(0, index)) +
    `<match>${escapeXml(matched)}</match>` +
    escapeXml(host.slice(index + matched.length))
  );
}

let inputSequence = 0;

async function translationSuggestion(text: string, sequence: number, t: TranslateFn) {
  await new Promise((resolve) => setTimeout(resolve, TRANSLATION_DELAY_MS));
  if (sequence !== inputSequence || text.trim().length < 2) return null;
  try {
    const result = await Promise.race([
      translate(text, browserLanguage()),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), TRANSLATION_TIMEOUT_MS),
      ),
    ]);
    if (result.text.trim().toLowerCase() === text.trim().toLowerCase()) return null;
    return {
      content: `${SEARCH_PREFIX}${result.text}`,
      description: `🌐 ${t('Translate', 'Перевод')}: <match>${escapeXml(result.text)}</match> <dim>(${escapeXml(result.sourceLang)} → ${escapeXml(result.targetLang)})</dim>`,
    };
  } catch {
    return null;
  }
}

async function onInputChanged(text: string, suggest: (s: chrome.omnibox.SuggestResult[]) => void) {
  const sequence = ++inputSequence;
  const { search, appearance } = await getSettings();
  const t = createTranslator(appearance.locale);
  const entries = await getSiteIndex(search.useHistory);
  const sites = matchSites(entries, text, search.layoutFix, 5);
  const switched = search.layoutFix ? switchLayout(text.trim()) : null;
  const redirect = search.layoutFix ? findLayoutRedirect(entries, text) : null;

  const suggestions: chrome.omnibox.SuggestResult[] = sites.map((site) => ({
    content: site.url,
    description:
      `<url>${highlight(site.host, site.matched)}</url>` +
      (site.title ? ` <dim>— ${escapeXml(site.title.slice(0, 80))}</dim>` : '') +
      (site.viaLayout ? ` <dim>· ${t('layout', 'раскладка')}</dim>` : ''),
  }));
  if (switched && switched !== text.trim()) {
    suggestions.push({
      content: `${SEARCH_PREFIX}${switched}`,
      description: `${t('Search', 'Искать')} “<match>${escapeXml(switched)}</match>” <dim>— ${t('layout fixed', 'исправлена раскладка')}</dim>`,
    });
  }

  void chrome.omnibox.setDefaultSuggestion({
    description: redirect
      ? `${t('Open', 'Перейти на')} <url>${escapeXml(new URL(redirect).host)}</url> <dim>— ${t('layout fixed', 'исправлена раскладка')}</dim>`
      : `${t('Search Google', 'Искать в Google')}: <match>%s</match>`,
  });

  // High-confidence layout site redirect (e.g. "пщщпду" → google.com): answer immediately.
  if (redirect) {
    suggest(suggestions.slice(0, 8));
    return;
  }

  const translation = await translationSuggestion(text, sequence, t);
  if (sequence !== inputSequence) return;
  if (translation) suggestions.push(translation);
  suggest(suggestions.slice(0, 8));
}

async function resolveTarget(text: string): Promise<{ url: string; host?: string }> {
  if (/^https?:\/\//i.test(text)) return { url: text, host: new URL(text).host };
  if (text.startsWith(SEARCH_PREFIX))
    return { url: googleSearchUrl(text.slice(SEARCH_PREFIX.length)) };

  const { search } = await getSettings();
  const entries = await getSiteIndex(search.useHistory);
  const redirect = search.layoutFix ? findLayoutRedirect(entries, text) : null;
  if (redirect) return { url: redirect, host: new URL(redirect).host };
  return { url: googleSearchUrl(text) };
}

async function onInputEntered(
  text: string,
  disposition: 'currentTab' | 'newForegroundTab' | 'newBackgroundTab',
) {
  const { url, host } = await resolveTarget(text.trim());
  if (host) void boostSite(host);
  if (disposition === 'currentTab') {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab?.id !== undefined) {
      await chrome.tabs.update(tab.id, { url });
      return;
    }
  }
  await chrome.tabs.create({ url, active: disposition !== 'newBackgroundTab' });
}

export function registerOmnibox(): void {
  chrome.omnibox.onInputStarted.addListener(() => {
    void (async () => {
      const { search } = await getSettings();
      await getSiteIndex(search.useHistory);
    })();
  });
  chrome.omnibox.onInputChanged.addListener((text, suggest) => void onInputChanged(text, suggest));
  chrome.omnibox.onInputEntered.addListener(
    (text, disposition) => void onInputEntered(text, disposition),
  );
}
