export type UiLocale = 'en' | 'ru';

export type TranslateFn = (en: string, ru: string) => string;

let currentLocale: UiLocale = 'en';

export function setUiLocale(locale: UiLocale): void {
  currentLocale = locale === 'ru' ? 'ru' : 'en';
}

export function getUiLocale(): UiLocale {
  return currentLocale;
}

/** Translates using the active content-script locale (defaults to English). */
export function t(en: string, ru: string): string {
  return currentLocale === 'ru' ? ru : en;
}

export function createTranslator(locale: UiLocale): TranslateFn {
  return (en: string, ru: string) => (locale === 'ru' ? ru : en);
}
