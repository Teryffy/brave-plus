import { hasCyrillic, ruToEn, switchLayout } from '@/utils/keyboardLayout';
import { mainLabel, normalizeHost, type SiteEntry } from './siteIndex';

export interface SiteSuggestion {
  url: string;
  host: string;
  title: string;
  /** The query variant that matched (raw or layout-switched). */
  matched: string;
  viaLayout: boolean;
  score: number;
}

const DOMAIN_LIKE = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/;

export const googleSearchUrl = (query: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(query)}`;

export function normalizeQuery(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');
}

function matchQuality(entry: SiteEntry, q: string): number {
  if (entry.host === q || entry.label === q) return 4;
  if (entry.host.startsWith(q)) return 3;
  if (entry.label.startsWith(q)) return 2.5;
  if (q.length >= 3 && entry.host.includes(`.${q}`)) return 1.5;
  return 0;
}

/** Sites matching the query or its layout-switched variant, ranked by personal popularity. */
export function matchSites(entries: SiteEntry[], query: string, layoutFix: boolean, limit = 5) {
  const raw = normalizeQuery(query);
  if (!raw || raw.includes(' ')) return [];
  const variants: { q: string; viaLayout: boolean }[] = [{ q: raw, viaLayout: false }];
  const switched = layoutFix ? switchLayout(raw) : null;
  if (switched && switched !== raw) variants.push({ q: normalizeQuery(switched), viaLayout: true });

  const best = new Map<string, SiteSuggestion>();
  for (const { q, viaLayout } of variants) {
    if (!q) continue;
    for (const entry of entries) {
      const quality = matchQuality(entry, q);
      if (!quality) continue;
      const score = Math.log2(entry.score + 2) * quality * (viaLayout ? 0.95 : 1);
      const existing = best.get(entry.host);
      if (!existing || existing.score < score) {
        best.set(entry.host, {
          url: `https://${entry.host}/`,
          host: entry.host,
          title: entry.title,
          matched: q,
          viaLayout,
          score,
        });
      }
    }
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * High-confidence redirect for text typed in the wrong layout:
 * a single Cyrillic token whose QWERTY form is a known site (`пщщпду` → google.com)
 * or a well-formed domain (`пщщпдуюсщь` → google.com). Returns `null` otherwise,
 * so real Russian queries are never hijacked.
 */
export function findLayoutRedirect(entries: SiteEntry[], query: string): string | null {
  const raw = query.trim();
  if (!raw || /\s/.test(raw) || !hasCyrillic(raw)) return null;
  const converted = normalizeQuery(ruToEn(raw));
  if (converted.length < 2 || !/^[a-z0-9.-]+$/.test(converted)) return null;

  if (DOMAIN_LIKE.test(converted)) {
    const known = entries.find((e) => e.host === normalizeHost(converted));
    return `https://${known?.host ?? converted}/`;
  }
  const exact = entries
    .filter((e) => e.label === converted && mainLabel(e.host) === converted)
    .sort((a, b) => b.score - a.score)[0];
  return exact ? `https://${exact.host}/` : null;
}
