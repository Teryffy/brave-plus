export const LANGUAGES: readonly { code: string; name: string }[] = [
  { code: 'ru', name: 'Русский' },
  { code: 'en', name: 'English' },
  { code: 'uk', name: 'Українська' },
  { code: 'be', name: 'Беларуская' },
  { code: 'kk', name: 'Қазақ тілі' },
  { code: 'de', name: 'Deutsch' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
  { code: 'pl', name: 'Polski' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'zh-CN', name: '中文 (简体)' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'ar', name: 'العربية' },
];

const displayNames = (() => {
  try {
    return new Intl.DisplayNames(['ru'], { type: 'language' });
  } catch {
    return null;
  }
})();

export function languageName(code: string): string {
  if (!code || code === 'auto') return 'Авто';
  const known = LANGUAGES.find((l) => l.code === code);
  if (known) return known.name;
  try {
    const name = displayNames?.of(code);
    return name ? name.charAt(0).toUpperCase() + name.slice(1) : code;
  } catch {
    return code;
  }
}

/** Primary language of the browser UI, e.g. `ru`. */
export function browserLanguage(): string {
  const lang = globalThis.chrome?.i18n?.getUILanguage?.() ?? globalThis.navigator?.language ?? 'en';
  return lang.split(/[-_]/)[0]?.toLowerCase() || 'en';
}

export function resolveTargetLanguage(setting: string): string {
  return setting === 'auto' ? browserLanguage() : setting;
}

/**
 * Cheap script-based language guess, used where a server-side detector is not
 * available (spell-check routing). Returns a LanguageTool language code.
 */
export function guessSpellLanguage(text: string): string {
  const cyrillic = (text.match(/[\u0400-\u04FF]/g) ?? []).length;
  const latin = (text.match(/[a-z]/gi) ?? []).length;
  if (cyrillic > latin) return /[іїєґ]/i.test(text) ? 'uk-UA' : 'ru-RU';
  if (/[äöüß]/i.test(text)) return 'de-DE';
  if (/[àâçéèêëîïôûùüÿœ]/i.test(text)) return 'fr';
  if (/[ñ¿¡]/i.test(text)) return 'es';
  if (/[ąćęłńóśźż]/i.test(text)) return 'pl-PL';
  return 'en-US';
}
