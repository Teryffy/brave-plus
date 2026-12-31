import { useEffect, useState } from 'react';
import { Compass, Globe, History, Keyboard, Navigation, RefreshCw } from 'lucide-react';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import { sendToBackground } from '@/shared/messages';
import type { Settings, SettingsPatch } from '@/storage/schema';
import { createTranslator } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

interface TopSite {
  host: string;
  title: string;
  score: number;
}

export function SearchSection({ settings, patch }: Props) {
  const t = createTranslator(settings.appearance.locale);
  const [topSites, setTopSites] = useState<TopSite[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const list = await sendToBackground('search:top-sites', { limit: 10 });
        if (active) setTopSites(list);
      } catch {
        /* ignore outside extension context */
      }
    })();
    return () => {
      active = false;
    };
  }, [settings.search.useHistory]);

  const handleRefresh = () => {
    setRefreshing(true);
    void (async () => {
      try {
        await sendToBackground('search:refresh-index', {});
        setTopSites(await sendToBackground('search:top-sites', { limit: 10 }));
      } finally {
        setRefreshing(false);
      }
    })();
  };

  return (
    <div className={styles.stack}>
      <Notice
        title={t(
          'Works in 3 places automatically — no extra setup',
          'Работает в 3 местах сразу — без настройки прав',
        )}
        tone="info"
        icon={<Compass size={16} />}
      >
        {settings.appearance.locale === 'ru' ? (
          <>
            <strong>1. Обычная адресная строка:</strong> напишите <strong>пщщпду</strong> (или{' '}
            <strong>нщгегиу</strong>, <strong>мл</strong>) и нажмите Enter — браузер сразу откроет{' '}
            <strong>google.com</strong> (самый популярный у вас домен).
            <br />
            <strong>2. Живые подсказки в адресной строке:</strong> введите{' '}
            <span className={styles.kbd}>b</span> + <span className={styles.kbd}>Пробел</span> для
            мгновенного списка ваших сайтов и перевода.
            <br />
            <strong>3. Поисковые сайты:</strong> на Google, Brave Search, Яндексе, Bing и DuckDuckGo
            панель показывает ваши популярные сайты и перевод прямо над строкой поиска.
          </>
        ) : (
          <>
            <strong>1. Regular address bar:</strong> type <strong>пщщпду</strong> (or{' '}
            <strong>нщгегиу</strong>, <strong>мл</strong>) in the wrong keyboard layout and press
            Enter — Brave+ opens <strong>google.com</strong> (your most-visited match).
            <br />
            <strong>2. Live Omnibox suggestions:</strong> type <span className={styles.kbd}>b</span>{' '}
            + <span className={styles.kbd}>Space</span> for instant personal site matches and
            translation.
            <br />
            <strong>3. Search engines:</strong> on Google, Brave Search, Yandex, Bing, and
            DuckDuckGo, a compact helper bar shows your top matching sites and inline translation.
          </>
        )}
      </Notice>

      <SettingGroup title={t('Smart Search & Keyboard Layout', 'Умный поиск и раскладка')}>
        <SettingRow
          label={t(
            'Auto-redirect from the regular address bar',
            'Автопереход из обычной адресной строки',
          )}
          description={t(
            'Instantly redirects mistyped layout queries (пщщпду → google.com) when pressing Enter without a prefix',
            'Мгновенно перенаправляет ошибочную раскладку (пщщпду → google.com) при нажатии Enter без префикса',
          )}
          icon={<Navigation size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.addressBarRedirect}
              onChange={(addressBarRedirect) => patch({ search: { addressBarRedirect } })}
              ariaLabel={t(
                'Auto-redirect from the regular address bar',
                'Автопереход из обычной адресной строки',
              )}
            />
          }
        />
        <SettingRow
          label={t('Smart helper bar on search pages', 'Умная панель на поисковых страницах')}
          description={t(
            'Shows sites ranked by personal popularity and live query translation on Google, Brave Search, Yandex, and Bing',
            'Показывает сайты по личной популярности и автоперевод запросов на Google, Brave Search, Яндексе и Bing',
          )}
          icon={<Globe size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.searchPageHelper}
              onChange={(searchPageHelper) => patch({ search: { searchPageHelper } })}
              ariaLabel={t(
                'Smart helper bar on search pages',
                'Умная панель на поисковых страницах',
              )}
            />
          }
        />
        <SettingRow
          label={t(
            'Keyboard Layout Auto-Fix (ЙЦУКЕН ⇄ QWERTY)',
            'Автоисправление раскладки (ЙЦУКЕН ⇄ QWERTY)',
          )}
          description={t(
            'Converts wrong-layout input like “пщщпду” into “google.com” and “ghbdtn” into “привет”',
            'Преобразует ошибочную раскладку вроде «пщщпду» в «google.com» и «ghbdtn» в «привет»',
          )}
          icon={<Keyboard size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.layoutFix}
              onChange={(layoutFix) => patch({ search: { layoutFix } })}
              ariaLabel={t('Keyboard layout auto-fix', 'Автоисправление раскладки в поиске')}
            />
          }
        />
        <SettingRow
          label={t(
            'Rank sites by personal visit frequency',
            'Сортировать сайты по личной популярности',
          )}
          description={t(
            'Analyzes the last 90 days of local browser history so your favorite sites always come first',
            'Анализирует вашу историю посещений за 90 дней, чтобы любимые сайты всегда были первыми',
          )}
          icon={<History size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.useHistory}
              onChange={(useHistory) => patch({ search: { useHistory } })}
              ariaLabel={t(
                'Use history to rank sites',
                'Использовать историю для ранжирования сайтов',
              )}
            />
          }
        />
      </SettingGroup>

      <SettingGroup
        title={t('Your Popular Sites Index', 'Ваш индекс популярных сайтов')}
        aside={
          <Button variant="ghost" disabled={refreshing} onClick={handleRefresh}>
            <RefreshCw size={14} />
            {refreshing
              ? t('Refreshing…', 'Обновление…')
              : t('Refresh from history', 'Обновить из истории')}
          </Button>
        }
      >
        <SettingRow
          label={t('Top 10 sites for auto-suggestions', 'Топ-10 сайтов для автовыдачи')}
          description={t(
            'Brave+ picks matching domains in this priority order',
            'Именно в этом порядке Brave+ выбирает сайт при совпадении по раскладке',
          )}
          stacked
        >
          {topSites.length > 0 ? (
            <div className={styles.siteRankList}>
              {topSites.map((site, i) => (
                <span key={site.host} className={styles.siteRankPill}>
                  <span className={styles.siteRankNum}>#{i + 1}</span>
                  <span>{site.host}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className={styles.emptyText}>{t('Loading index…', 'Индекс загружается…')}</p>
          )}
        </SettingRow>
      </SettingGroup>
    </div>
  );
}
