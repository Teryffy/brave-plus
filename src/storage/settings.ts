import { t } from '@/utils/i18n';
import { isPlainObject } from '@/utils/object';
import { getDictionary } from './dictionary';
import {
  DEFAULT_SETTINGS,
  type Settings,
  type SettingsPatch,
  type SettingsSection,
} from './schema';
import {
  getSiteVideoSpeeds,
  sanitizeSiteSpeeds,
  saveSiteVideoSpeeds,
  type VideoSiteSpeeds,
} from './videoSpeeds';

export * from './schema';
export * from './presets';

const STORAGE_KEY = 'settings';
const DICTIONARY_KEY = 'userDictionary';

export interface SettingsBackup {
  app: 'Brave+';
  formatVersion: 1;
  exportedAt: string;
  settings: Settings;
  dictionary?: string[];
  videoSiteSpeeds?: VideoSiteSpeeds;
}

/**
 * Merges a stored (possibly partial / outdated) value onto the defaults so that
 * new settings added in future versions always have a value.
 */
export function normalizeSettings(raw: unknown): Settings {
  const result = structuredClone(DEFAULT_SETTINGS);
  if (!isPlainObject(raw)) return result;

  for (const section of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    if (section === 'schemaVersion') continue;
    const stored = raw[section];
    if (!isPlainObject(stored)) continue;
    const target = result[section] as unknown as Record<string, unknown>;
    for (const [key, value] of Object.entries(stored)) {
      if (!(key in target)) continue;
      const fallback = target[key];
      const sameType =
        typeof value === typeof fallback && Array.isArray(value) === Array.isArray(fallback);
      if (sameType) target[key] = value;
    }
  }
  return result;
}

export async function getSettings(): Promise<Settings> {
  try {
    const stored = await chrome.storage.sync.get(STORAGE_KEY);
    return normalizeSettings(stored[STORAGE_KEY]);
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function applyPatch(current: Settings, patch: SettingsPatch): Settings {
  const next = structuredClone(current);
  for (const [section, values] of Object.entries(patch) as [SettingsSection, object][]) {
    Object.assign(next[section], values);
  }
  return next;
}

export async function updateSettings(patch: SettingsPatch): Promise<Settings> {
  const next = applyPatch(await getSettings(), patch);
  await chrome.storage.sync.set({ [STORAGE_KEY]: next });
  return next;
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEY]: settings });
}

export async function resetSettings(): Promise<Settings> {
  const defaults = structuredClone(DEFAULT_SETTINGS);
  await chrome.storage.sync.set({ [STORAGE_KEY]: defaults });
  return defaults;
}

/** Subscribes to settings changes from any context. Returns an unsubscribe function. */
export function watchSettings(callback: (settings: Settings) => void): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== 'sync' || !(STORAGE_KEY in changes)) return;
    callback(normalizeSettings(changes[STORAGE_KEY]?.newValue));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

/** Builds a portable JSON backup of settings (and optionally user dictionary / API key). */
export async function exportBackup(options: {
  includeDictionary: boolean;
  includeApiKey: boolean;
}): Promise<SettingsBackup> {
  const settings = await getSettings();
  if (!options.includeApiKey) settings.ai.apiKey = '';
  const backup: SettingsBackup = {
    app: 'Brave+',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    settings,
    videoSiteSpeeds: await getSiteVideoSpeeds(),
  };
  if (options.includeDictionary) {
    backup.dictionary = await getDictionary();
  }
  return backup;
}

/** Validates and parses a JSON string exported from Brave+. */
export function parseBackupJson(rawText: string): {
  settings: Settings;
  dictionary: string[] | null;
  videoSiteSpeeds: VideoSiteSpeeds | null;
  exportedAt: string | null;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(t('File is not valid JSON.', 'Файл не является корректным JSON.'));
  }
  if (!isPlainObject(parsed)) {
    throw new Error(
      t('Invalid Brave+ settings file format.', 'Некорректный формат файла настроек Brave+.'),
    );
  }

  // Accept either full SettingsBackup wrapper or a raw Settings object.
  const rawSettings = isPlainObject(parsed.settings) ? parsed.settings : parsed;
  const hasKnownSection = [
    'imageTools',
    'textTools',
    'appearance',
    'ai',
    'tabs',
    'search',
    'video',
    'spell',
  ].some((k) => k in rawSettings);
  if (!hasKnownSection) {
    throw new Error(
      t('No Brave+ settings were found in this file.', 'В файле не найдены настройки Brave+.'),
    );
  }

  const settings = normalizeSettings(rawSettings);
  const rawDict = parsed.dictionary;
  const dictionary = Array.isArray(rawDict)
    ? [
        ...new Set(
          rawDict
            .filter((w): w is string => typeof w === 'string')
            .map((w) => w.trim().toLocaleLowerCase())
            .filter(Boolean),
        ),
      ].sort((a, b) => a.localeCompare(b))
    : null;

  const videoSiteSpeeds = isPlainObject(parsed.videoSiteSpeeds)
    ? sanitizeSiteSpeeds(parsed.videoSiteSpeeds)
    : null;
  const exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null;
  return { settings, dictionary, videoSiteSpeeds, exportedAt };
}

/** Applies a parsed backup to `chrome.storage.sync` (and optionally `userDictionary`). */
export async function applyBackup(rawText: string): Promise<{
  settings: Settings;
  dictionaryCount: number | null;
}> {
  const { settings, dictionary, videoSiteSpeeds } = parseBackupJson(rawText);
  await saveSettings(settings);
  if (dictionary !== null) {
    await chrome.storage.local.set({ [DICTIONARY_KEY]: dictionary.slice(-5000) });
  }
  if (videoSiteSpeeds !== null) {
    await saveSiteVideoSpeeds(videoSiteSpeeds);
  }
  return { settings, dictionaryCount: dictionary ? dictionary.length : null };
}
