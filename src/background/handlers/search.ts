import { buildSiteIndex, getSiteIndex } from '@/services/search/siteIndex';
import { findLayoutRedirect, matchSites } from '@/services/search/smartSearch';
import { translate } from '@/services/translate/translator';
import { getSettings } from '@/storage/settings';
import { hasCyrillic, switchLayout } from '@/utils/keyboardLayout';
import { browserLanguage } from '@/utils/language';
import type { Handlers } from '../router';

export const suggestSearch: Handlers['search:suggest'] = async ({
  query,
  includeTranslation = true,
}) => {
  const clean = query.trim();
  if (!clean) {
    return { sites: [], switchedQuery: null, redirectUrl: null, translation: null };
  }

  const { search } = await getSettings();
  const entries = await getSiteIndex(search.useHistory);
  const sites = matchSites(entries, clean, search.layoutFix, 5).map((s) => ({
    url: s.url,
    host: s.host,
    title: s.title,
    viaLayout: s.viaLayout,
  }));
  const switchedQuery = search.layoutFix ? switchLayout(clean) : null;
  const redirectUrl = search.layoutFix ? findLayoutRedirect(entries, clean) : null;

  let translation = null;
  // Translate meaningful Russian queries (not pure keyboard-layout typos that resolved to a site).
  if (includeTranslation && !redirectUrl && clean.length >= 2 && hasCyrillic(clean)) {
    try {
      const target = browserLanguage() === 'ru' ? 'en' : browserLanguage();
      const res = await translate(clean, target);
      if (res.text.trim().toLowerCase() !== clean.toLowerCase()) {
        translation = res;
      }
    } catch {
      /* translation is best-effort for search hints */
    }
  }

  return {
    sites,
    switchedQuery: switchedQuery && switchedQuery !== clean ? switchedQuery : null,
    redirectUrl,
    translation,
  };
};

export const getTopSites: Handlers['search:top-sites'] = async ({ limit = 8 }) => {
  const { search } = await getSettings();
  const entries = await getSiteIndex(search.useHistory);
  return entries.slice(0, limit).map(({ host, title, score }) => ({ host, title, score }));
};

export const refreshSiteIndex: Handlers['search:refresh-index'] = async () => {
  const { search } = await getSettings();
  const entries = await buildSiteIndex(search.useHistory);
  return entries.length;
};
