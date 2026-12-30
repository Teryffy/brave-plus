import type { TranslationResult } from '@/shared/messages';

/**
 * Free, key-less translation providers, tried in order until one succeeds.
 * Runs in the background service worker (host permissions bypass CORS).
 */
interface TranslationProvider {
  name: string;
  translate: (text: string, target: string, signal: AbortSignal) => Promise<TranslationResult>;
}

const MAX_CHARS = 5000;
const TIMEOUT_MS = 12_000;

/** Public endpoint used by Google Translate web widgets (`client=gtx`). */
const googleGtx: TranslationProvider = {
  name: 'Google',
  async translate(text, target, signal) {
    const url = new URL('https://translate.googleapis.com/translate_a/single');
    url.search = new URLSearchParams({
      client: 'gtx',
      sl: 'auto',
      tl: target,
      dt: 't',
      dj: '1',
    }).toString();
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: new URLSearchParams({ q: text }),
      signal,
    });
    if (!response.ok) throw new Error(`Google: HTTP ${response.status}`);
    const json = (await response.json()) as { sentences?: { trans?: string }[]; src?: string };
    const translated = (json.sentences ?? []).map((s) => s.trans ?? '').join('');
    if (!translated) throw new Error('Google: пустой ответ');
    return {
      text: translated,
      sourceLang: json.src ?? 'auto',
      targetLang: target,
      provider: this.name,
    };
  },
};

/** MyMemory — free tier, ~5000 chars/day per IP without a key. */
const myMemory: TranslationProvider = {
  name: 'MyMemory',
  async translate(text, target, signal) {
    const source = /[\u0400-\u04FF]/.test(text) ? 'ru' : 'en';
    const from = source === target ? (target === 'en' ? 'ru' : 'en') : source;
    const url = new URL('https://api.mymemory.translated.net/get');
    url.search = new URLSearchParams({
      q: text.slice(0, 500),
      langpair: `${from}|${target}`,
    }).toString();
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`MyMemory: HTTP ${response.status}`);
    const json = (await response.json()) as {
      responseData?: { translatedText?: string };
      responseStatus?: number | string;
    };
    const translated = json.responseData?.translatedText;
    if (!translated || Number(json.responseStatus) !== 200)
      throw new Error('MyMemory: ошибка перевода');
    return { text: translated, sourceLang: from, targetLang: target, provider: this.name };
  },
};

const PROVIDERS: TranslationProvider[] = [googleGtx, myMemory];

export async function translate(text: string, target: string): Promise<TranslationResult> {
  const input = text.trim().slice(0, MAX_CHARS);
  if (!input) throw new Error('Нет текста для перевода');

  const errors: string[] = [];
  for (const provider of PROVIDERS) {
    try {
      const result = await provider.translate(input, target, AbortSignal.timeout(TIMEOUT_MS));
      // If the text is already in the target language, translate to English instead
      // (or to Russian when the target itself is English).
      if (result.sourceLang === target) {
        const fallback = target === 'en' ? 'ru' : 'en';
        return await provider.translate(input, fallback, AbortSignal.timeout(TIMEOUT_MS));
      }
      return result;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  throw new Error(`Не удалось перевести текст. ${errors.join('; ')}`);
}
