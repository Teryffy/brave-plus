import { boostSite, getSiteIndex } from '@/services/search/siteIndex';
import { findLayoutRedirect } from '@/services/search/smartSearch';
import { getSettings } from '@/storage/settings';

/**
 * Wrong-layout fix for the regular address bar (no keyword needed).
 *
 * Watches navigations to popular search engines (`onBeforeNavigate` for instant
 * redirect before the search page renders, plus `onCommitted` as backup).
 * When a query is typed in the wrong Cyrillic layout (`пщщпду` → google.com,
 * `нщгегиу` → youtube.com, `мл` → vk.com), redirects directly to the user's
 * most visited matching site.
 */
interface SearchEngine {
  host: RegExp;
  path: RegExp;
  param: string;
}

const ENGINES: SearchEngine[] = [
  { host: /(^|\.)google\.[a-z.]+$/, path: /^\/search/, param: 'q' },
  { host: /^search\.brave\.com$/, path: /^\/search/, param: 'q' },
  { host: /(^|\.)bing\.com$/, path: /^\/search/, param: 'q' },
  { host: /(^|\.)duckduckgo\.com$/, path: /^\/$/, param: 'q' },
  { host: /(^|\.)(yandex\.[a-z.]+|ya\.ru)$/, path: /^\/search/, param: 'text' },
  { host: /(^|\.)ecosia\.org$/, path: /^\/search/, param: 'q' },
  { host: /(^|\.)startpage\.com$/, path: /^\/(sp\/)?search/, param: 'q' },
  { host: /(^|\.)kagi\.com$/, path: /^\/search/, param: 'q' },
];

/** Deduplicates `onBeforeNavigate` and `onCommitted` firing for the same tab navigation. */
const recentRedirects = new Map<number, { query: string; at: number }>();

function extractQuery(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.searchParams.get('bp_raw') === '1') return null;
  const engine = ENGINES.find((e) => e.host.test(url.hostname) && e.path.test(url.pathname));
  return engine ? url.searchParams.get(engine.param) : null;
}

async function handleNavigation(tabId: number, rawUrl: string): Promise<void> {
  const query = extractQuery(rawUrl);
  if (!query) return;

  const now = Date.now();
  const prev = recentRedirects.get(tabId);
  if (prev && prev.query === query && now - prev.at < 4000) return;

  const { search } = await getSettings();
  if (!search.layoutFix || !search.addressBarRedirect) return;

  const redirect = findLayoutRedirect(await getSiteIndex(search.useHistory), query);
  if (!redirect) return;

  recentRedirects.set(tabId, { query, at: now });
  await chrome.tabs.update(tabId, { url: redirect }).catch(() => undefined);
  void boostSite(new URL(redirect).host);
}

let registered = false;

/** Must run synchronously at service-worker start-up. */
export function registerAddressBarFix(): void {
  if (registered || !chrome.webNavigation) return;
  registered = true;

  const filter: chrome.webNavigation.WebNavigationEventFilter = {
    url: [{ queryContains: 'q=' }, { queryContains: 'text=' }],
  };

  chrome.webNavigation.onBeforeNavigate.addListener((details) => {
    if (details.frameId !== 0) return;
    void handleNavigation(details.tabId, details.url);
  }, filter);

  chrome.webNavigation.onCommitted.addListener((details) => {
    if (details.frameId !== 0) return;
    const fromAddressBar =
      details.transitionType === 'generated' ||
      details.transitionQualifiers.includes('from_address_bar');
    if (!fromAddressBar) return;
    void handleNavigation(details.tabId, details.url);
  }, filter);

  chrome.tabs.onRemoved.addListener((tabId) => {
    recentRedirects.delete(tabId);
  });
}
