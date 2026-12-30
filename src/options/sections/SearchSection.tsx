import { useEffect, useState } from 'react';
import { Compass, Globe, History, Keyboard, Navigation, RefreshCw } from 'lucide-react';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import { sendToBackground } from '@/shared/messages';
import type { Settings, SettingsPatch } from '@/storage/schema';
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
        title="Работает в 3 местах сразу — без настройки прав"
        tone="info"
        icon={<Compass size={16} />}
      >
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
      </Notice>

      <SettingGroup title="Умный поиск и раскладка">
        <SettingRow
          label="Автопереход из обычной адресной строки"
          description="Мгновенно перенаправляет ошибочную раскладку (пщщпду → google.com) при нажатии Enter без префикса"
          icon={<Navigation size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.addressBarRedirect}
              onChange={(addressBarRedirect) => patch({ search: { addressBarRedirect } })}
              ariaLabel="Автопереход из обычной адресной строки"
            />
          }
        />
        <SettingRow
          label="Умная панель на поисковых страницах"
          description="Показывает сайты по личной популярности и автоперевод запросов на Google, Brave Search, Яндексе и Bing"
          icon={<Globe size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.searchPageHelper}
              onChange={(searchPageHelper) => patch({ search: { searchPageHelper } })}
              ariaLabel="Умная панель на поисковых страницах"
            />
          }
        />
        <SettingRow
          label="Автоисправление раскладки (ЙЦУКЕН ⇄ QWERTY)"
          description="Преобразует ошибочную раскладку вроде «пщщпду» в «google.com» и «ghbdtn» в «привет»"
          icon={<Keyboard size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.layoutFix}
              onChange={(layoutFix) => patch({ search: { layoutFix } })}
              ariaLabel="Автоисправление раскладки в поиске"
            />
          }
        />
        <SettingRow
          label="Сортировать сайты по личной популярности"
          description="Анализирует вашу историю посещений за 90 дней, чтобы любимые сайты всегда были первыми"
          icon={<History size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.search.useHistory}
              onChange={(useHistory) => patch({ search: { useHistory } })}
              ariaLabel="Использовать историю для ранжирования сайтов"
            />
          }
        />
      </SettingGroup>

      <SettingGroup
        title="Ваш индекс популярных сайтов"
        aside={
          <Button variant="ghost" disabled={refreshing} onClick={handleRefresh}>
            <RefreshCw size={14} />
            {refreshing ? 'Обновление…' : 'Обновить из истории'}
          </Button>
        }
      >
        <SettingRow
          label="Топ-10 сайтов для автовыдачи"
          description="Именно в этом порядке Brave+ выбирает сайт при совпадении по раскладке"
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
            <p className={styles.emptyText}>Индекс загружается…</p>
          )}
        </SettingRow>
      </SettingGroup>
    </div>
  );
}
