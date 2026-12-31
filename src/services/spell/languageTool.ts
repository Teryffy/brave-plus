import type { SpellCheckResult, SpellMatch } from '@/shared/messages';
import { guessSpellLanguage } from '@/utils/language';

/**
 * LanguageTool HTTP API client (https://languagetool.org/http-api/).
 * Only spelling issues (`misspelling`) are returned — grammar/style hints are ignored.
 */
interface LtMatch {
  offset: number;
  length: number;
  replacements: { value: string }[];
  rule: { issueType?: string; category?: { id?: string } };
}

interface LtResponse {
  language?: { code?: string; detectedLanguage?: { code?: string } };
  matches?: LtMatch[];
}

const MAX_SUGGESTIONS = 3;
const MAX_TEXT = 6000;
const cache = new Map<string, SpellCheckResult>();
const CACHE_LIMIT = 200;

const isSpelling = (m: LtMatch) =>
  m.rule.issueType === 'misspelling' || m.rule.category?.id === 'TYPOS';

export async function checkSpelling(
  text: string,
  language: string,
  serverUrl: string,
): Promise<SpellCheckResult> {
  const input = text.slice(0, MAX_TEXT);
  const lang = language === 'auto' ? guessSpellLanguage(input) : language;
  const key = `${serverUrl}|${lang}|${input}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const endpoint = new URL('/v2/check', serverUrl);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ text: input, language: lang, level: 'default' }),
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 429)
    throw new Error('LanguageTool: rate limit exceeded, please try again later');
  if (!response.ok) throw new Error(`LanguageTool: HTTP ${response.status}`);

  const json = (await response.json()) as LtResponse;
  const matches: SpellMatch[] = (json.matches ?? []).filter(isSpelling).map((m) => ({
    offset: m.offset,
    length: m.length,
    word: input.slice(m.offset, m.offset + m.length),
    suggestions: m.replacements.slice(0, MAX_SUGGESTIONS).map((r) => r.value),
  }));

  const result: SpellCheckResult = { language: json.language?.code ?? lang, matches };
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(key, result);
  return result;
}
