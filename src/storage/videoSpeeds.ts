/**
 * Per-site remembered video playback speeds (`youtube.com` -> `1.5`, `twitch.tv` -> `1`, etc.).
 * Persisted in `chrome.storage.sync` so speeds stay synced across sessions and devices.
 */

const SPEEDS_KEY = 'videoSiteSpeeds';
const MAX_STORED_SITES = 150;

export type VideoSiteSpeeds = Record<string, number>;

export function normalizeVideoHost(rawHost: string): string {
  return rawHost
    .trim()
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/^m\./, '');
}

export function clampVideoSpeed(rate: number): number {
  return Math.max(0.25, Math.min(4, Math.round(rate * 100) / 100));
}

export function sanitizeSiteSpeeds(raw: unknown): VideoSiteSpeeds {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const clean: VideoSiteSpeeds = {};
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, MAX_STORED_SITES);
  for (const [host, rate] of entries) {
    const cleanHost = normalizeVideoHost(host);
    if (!cleanHost || typeof rate !== 'number' || !Number.isFinite(rate)) continue;
    clean[cleanHost] = clampVideoSpeed(rate);
  }
  return clean;
}

export async function getSiteVideoSpeeds(): Promise<VideoSiteSpeeds> {
  try {
    const stored = await chrome.storage.sync.get(SPEEDS_KEY);
    return sanitizeSiteSpeeds(stored[SPEEDS_KEY]);
  } catch {
    try {
      const local = await chrome.storage.local.get(SPEEDS_KEY);
      return sanitizeSiteSpeeds(local[SPEEDS_KEY]);
    } catch {
      return {};
    }
  }
}

export async function saveSiteVideoSpeeds(speeds: VideoSiteSpeeds): Promise<void> {
  const clean = sanitizeSiteSpeeds(speeds);
  await chrome.storage.local.set({ [SPEEDS_KEY]: clean }).catch(() => undefined);
  await chrome.storage.sync.set({ [SPEEDS_KEY]: clean }).catch(() => undefined);
}

export async function setSiteVideoSpeed(host: string, rate: number): Promise<VideoSiteSpeeds> {
  const cleanHost = normalizeVideoHost(host);
  if (!cleanHost) return getSiteVideoSpeeds();
  const current = await getSiteVideoSpeeds();
  const next: VideoSiteSpeeds = { ...current, [cleanHost]: clampVideoSpeed(rate) };
  // Enforce cap by dropping oldest key if over limit
  const keys = Object.keys(next);
  if (keys.length > MAX_STORED_SITES) {
    const dropKey = keys[0];
    if (dropKey) Reflect.deleteProperty(next, dropKey);
  }
  await saveSiteVideoSpeeds(next);
  return next;
}

export async function removeSiteVideoSpeed(host: string): Promise<VideoSiteSpeeds> {
  const cleanHost = normalizeVideoHost(host);
  const current = await getSiteVideoSpeeds();
  if (cleanHost in current) {
    Reflect.deleteProperty(current, cleanHost);
    await saveSiteVideoSpeeds(current);
  }
  return current;
}

export async function clearSiteVideoSpeeds(): Promise<void> {
  await saveSiteVideoSpeeds({});
}

export function watchSiteVideoSpeeds(callback: (speeds: VideoSiteSpeeds) => void): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if ((area !== 'sync' && area !== 'local') || !(SPEEDS_KEY in changes)) return;
    callback(sanitizeSiteSpeeds(changes[SPEEDS_KEY]?.newValue));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
