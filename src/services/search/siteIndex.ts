/**
 * Index of the user's most visited sites, used to rank smart-search suggestions
 * ("по популярности мной используемого сайта"). Built from `chrome.history`
 * when the optional `history` permission is granted, otherwise from a built-in
 * list of popular sites plus sites the user opened via the extension.
 */
export interface SiteEntry {
  host: string;
  /** Main label of the domain: `google` for `www.google.com`. */
  label: string;
  title: string;
  score: number;
}

interface StoredIndex {
  builtAt: number;
  /** The `useHistory` setting the index was built with. */
  useHistory: boolean;
  fromHistory: boolean;
  entries: SiteEntry[];
}

const INDEX_KEY = 'siteIndex';
const BOOSTS_KEY = 'siteBoosts';
const STALE_MS = 3 * 60 * 60 * 1000;
const HISTORY_DAYS = 90;
const MAX_ENTRIES = 2000;

const POPULAR_SITES = [
  'google.com',
  'youtube.com',
  'gmail.com',
  'github.com',
  'wikipedia.org',
  'reddit.com',
  'twitter.com',
  'x.com',
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'amazon.com',
  'netflix.com',
  'twitch.tv',
  'kick.com',
  'vimeo.com',
  'spotify.com',
  'stackoverflow.com',
  'chatgpt.com',
  'claude.ai',
  'gemini.google.com',
  'perplexity.ai',
  'translate.google.com',
  'yandex.ru',
  'ya.ru',
  'vk.com',
  'mail.ru',
  'ok.ru',
  'dzen.ru',
  'rutube.ru',
  'ozon.ru',
  'wildberries.ru',
  'avito.ru',
  'gosuslugi.ru',
  'habr.com',
  'kinopoisk.ru',
  'market.yandex.ru',
  'telegram.org',
  'web.telegram.org',
  'whatsapp.com',
  'discord.com',
  'notion.so',
  'figma.com',
  'apple.com',
  'microsoft.com',
  'outlook.com',
  'live.com',
  'bing.com',
  'duckduckgo.com',
  'search.brave.com',
  'tiktok.com',
  'pinterest.com',
  'aliexpress.com',
  'ebay.com',
  'hh.ru',
];

const SECOND_LEVEL = new Set(['co', 'com', 'org', 'net', 'gov', 'edu', 'ac', 'msk', 'spb']);

export function normalizeHost(host: string): string {
  return host.toLowerCase().replace(/^www\d*\./, '');
}

export function mainLabel(host: string): string {
  const labels = normalizeHost(host).split('.');
  if (labels.length < 2) return labels[0] ?? host;
  const secondLast = labels.at(-2)!;
  if (labels.length >= 3 && SECOND_LEVEL.has(secondLast)) return labels.at(-3)!;
  return secondLast;
}

const entryFor = (host: string, score: number, title = ''): SiteEntry => ({
  host: normalizeHost(host),
  label: mainLabel(host),
  title,
  score,
});

async function hasHistoryPermission(): Promise<boolean> {
  try {
    return await chrome.permissions.contains({ permissions: ['history'] });
  } catch {
    return false;
  }
}

async function getBoosts(): Promise<Record<string, number>> {
  const stored = await chrome.storage.local.get(BOOSTS_KEY);
  return (stored[BOOSTS_KEY] as Record<string, number> | undefined) ?? {};
}

/** Remembers that the user opened a site via smart search, so it ranks higher next time. */
export async function boostSite(host: string): Promise<void> {
  const boosts = await getBoosts();
  const key = normalizeHost(host);
  boosts[key] = (boosts[key] ?? 0) + 1;
  await chrome.storage.local.set({ [BOOSTS_KEY]: boosts });
}

async function buildFromHistory(): Promise<Map<string, SiteEntry>> {
  const map = new Map<string, SiteEntry>();
  const startTime = Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000;
  const items = await chrome.history.search({ text: '', startTime, maxResults: 20_000 });
  const now = Date.now();
  for (const item of items) {
    if (!item.url?.startsWith('http')) continue;
    let host: string;
    try {
      host = normalizeHost(new URL(item.url).hostname);
    } catch {
      continue;
    }
    const ageDays = (now - (item.lastVisitTime ?? now)) / 86_400_000;
    const recency = Math.max(0.3, 1 - ageDays / HISTORY_DAYS);
    const points = ((item.visitCount ?? 1) + (item.typedCount ?? 0) * 4) * recency;
    const existing = map.get(host);
    if (existing) {
      existing.score += points;
      if (!existing.title && item.title) existing.title = item.title;
    } else {
      map.set(host, entryFor(host, points, item.title ?? ''));
    }
  }
  return map;
}

export async function buildSiteIndex(useHistory: boolean): Promise<SiteEntry[]> {
  const fromHistory = useHistory && (await hasHistoryPermission());
  const map = fromHistory ? await buildFromHistory() : new Map<string, SiteEntry>();

  POPULAR_SITES.forEach((host, i) => {
    if (!map.has(host)) map.set(host, entryFor(host, 1 - i / (POPULAR_SITES.length * 2)));
  });
  for (const [host, count] of Object.entries(await getBoosts())) {
    const entry = map.get(host) ?? entryFor(host, 0);
    entry.score += count * 10;
    map.set(host, entry);
  }

  const entries = [...map.values()].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
  memoryIndex = { builtAt: Date.now(), useHistory, fromHistory, entries };
  await chrome.storage.local.set({ [INDEX_KEY]: memoryIndex });
  return entries;
}

let memoryIndex: StoredIndex | null = null;

export async function getSiteIndex(useHistory: boolean): Promise<SiteEntry[]> {
  if (!memoryIndex) {
    const stored = await chrome.storage.local.get(INDEX_KEY);
    memoryIndex = (stored[INDEX_KEY] as StoredIndex | undefined) ?? null;
  }
  const canUseHistory = useHistory && (await hasHistoryPermission());
  if (
    !memoryIndex ||
    Date.now() - memoryIndex.builtAt > STALE_MS ||
    memoryIndex.useHistory !== useHistory ||
    memoryIndex.fromHistory !== canUseHistory
  ) {
    return buildSiteIndex(useHistory);
  }
  return memoryIndex.entries;
}

export function invalidateSiteIndex(): void {
  memoryIndex = null;
  void chrome.storage.local.remove(INDEX_KEY);
}
