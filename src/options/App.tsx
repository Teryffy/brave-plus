import { useEffect, useState, type ReactNode } from 'react';
import {
  CheckCircle2,
  Compass,
  FolderSync,
  Image as ImageIcon,
  Layers,
  Palette,
  PictureInPicture2,
  Sparkles,
  SpellCheck,
  Type,
  X,
} from 'lucide-react';
import brandIconUrl from '@/assets/brand.svg';
import { Button } from '@/components/Button';
import { useSettings } from '@/hooks/useSettings';
import { STYLE_PRESETS } from '@/storage/presets';
import { createTranslator, setUiLocale, type UiLocale } from '@/utils/i18n';
import styles from './App.module.css';
import { AiSection } from './sections/AiSection';
import { AppearanceSection } from './sections/AppearanceSection';
import { BackupSection } from './sections/BackupSection';
import { ImagesSection } from './sections/ImagesSection';
import { SearchSection } from './sections/SearchSection';
import { SpellSection } from './sections/SpellSection';
import { TabsSection } from './sections/TabsSection';
import { TextSection } from './sections/TextSection';
import { VideoSection } from './sections/VideoSection';

type SectionId =
  'images' | 'text' | 'video' | 'ai' | 'spell' | 'tabs' | 'search' | 'appearance' | 'backup';

interface NavCategory {
  id: SectionId;
  label: { en: string; ru: string };
  subtitle: { en: string; ru: string };
  color: string;
  icon: ReactNode;
}

const CATEGORIES: readonly NavCategory[] = [
  {
    id: 'images',
    label: { en: 'Images', ru: 'Изображения' },
    subtitle: {
      en: 'Hover delay, Google Lens, download, QR scanner, OCR, and copy',
      ru: 'Задержка наведения, Google Lens, скачивание, QR-сканер, OCR и копирование',
    },
    color: 'linear-gradient(180deg, #409cff, #007aff)',
    icon: <ImageIcon size={15} strokeWidth={1.9} />,
  },
  {
    id: 'text',
    label: { en: 'Text Selection', ru: 'Выделение текста' },
    subtitle: {
      en: 'Floating toolbar, instant inline Popover translation, and web search',
      ru: 'Плавающая панель, мгновенный перевод внутри Popover и поиск',
    },
    color: 'linear-gradient(180deg, #6e6ce8, #5856d6)',
    icon: <Type size={15} strokeWidth={1.9} />,
  },
  {
    id: 'video',
    label: { en: 'Video', ru: 'Видео' },
    subtitle: {
      en: 'Auto Picture-in-Picture and per-site playback speed memory',
      ru: 'Автоматический Picture-in-Picture и память скорости видео по сайтам',
    },
    color: 'linear-gradient(180deg, #ff5e62, #ff2d55)',
    icon: <PictureInPicture2 size={15} strokeWidth={1.9} />,
  },
  {
    id: 'ai',
    label: { en: 'AI', ru: 'ИИ' },
    subtitle: {
      en: 'Instant inline AI answers in Popover, custom API keys, or web chats',
      ru: 'Мгновенные ответы ИИ прямо в Popover, свой API-ключ или веб-чат',
    },
    color: 'linear-gradient(180deg, #c66cff, #af52de)',
    icon: <Sparkles size={15} strokeWidth={1.9} />,
  },
  {
    id: 'spell',
    label: { en: 'Spell Check (T9)', ru: 'Исправление (T9)' },
    subtitle: {
      en: 'Right-click typo suggestions via LanguageTool and personal dictionary',
      ru: 'Умные подсказки по ПКМ через LanguageTool и личный словарь',
    },
    color: 'linear-gradient(180deg, #4cd964, #28a745)',
    icon: <SpellCheck size={15} strokeWidth={1.9} />,
  },
  {
    id: 'tabs',
    label: { en: 'Tabs', ru: 'Вкладки' },
    subtitle: {
      en: 'Smart Tab Return — jump back to the last active or opener tab',
      ru: 'Smart Tab Return — возврат на последнюю активную вкладку или вкладку-источник',
    },
    color: 'linear-gradient(180deg, #5ac8fa, #30b0c7)',
    icon: <Layers size={15} strokeWidth={1.9} />,
  },
  {
    id: 'search',
    label: { en: 'Smart Search', ru: 'Умный поиск' },
    subtitle: {
      en: 'Keyboard layout auto-fix (пщщпду → google.com), history ranking, and translation',
      ru: 'Автоисправление раскладки (пщщпду → google.com), история и перевод',
    },
    color: 'linear-gradient(180deg, #ffb340, #ff9500)',
    icon: <Compass size={15} strokeWidth={1.9} />,
  },
  {
    id: 'appearance',
    label: { en: 'Styles & Themes', ru: 'Стили и темы' },
    subtitle: {
      en: '9 design presets, accent colors, glass blur, corner radius, and animations',
      ru: '9 пресетов дизайна, цвета, размытие стекла, скругления и анимации',
    },
    color: 'linear-gradient(180deg, #ff6482, #e03c68)',
    icon: <Palette size={15} strokeWidth={1.9} />,
  },
  {
    id: 'backup',
    label: { en: 'Backup & Sync', ru: 'Бэкап и перенос' },
    subtitle: {
      en: 'Save all settings to a .json file, drag-and-drop import, and reset',
      ru: 'Сохранение всех настроек в .json файл, импорт перетаскиванием и сброс',
    },
    color: 'linear-gradient(180deg, #8e8e93, #636366)',
    icon: <FolderSync size={15} strokeWidth={1.9} />,
  },
];

function resolveHashSection(): { section: SectionId; welcome: boolean } {
  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (hash === 'welcome') return { section: 'images', welcome: true };
  const match = CATEGORIES.find((c) => c.id === hash);
  return { section: match ? match.id : 'images', welcome: false };
}

export function App() {
  const { settings, loaded, patch, replace, reset } = useSettings();
  const initial = resolveHashSection();
  const [active, setActive] = useState<SectionId>(initial.section);
  const [showWelcome, setShowWelcome] = useState<boolean>(initial.welcome);

  const locale: UiLocale = settings.appearance.locale;
  const t = createTranslator(locale);

  useEffect(() => {
    setUiLocale(locale);
    document.documentElement.lang = locale;
    document.title = locale === 'ru' ? 'Brave+ — Настройки' : 'Brave+ — Settings';
  }, [locale]);

  useEffect(() => {
    const onHashChange = () => {
      const next = resolveHashSection();
      setActive(next.section);
      if (next.welcome) setShowWelcome(true);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectSection = (id: SectionId) => {
    setActive(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  const current = CATEGORIES.find((c) => c.id === active) ?? CATEGORIES[0]!;
  const presetMeta = STYLE_PRESETS.find((p) => p.id === settings.appearance.preset);
  const version = chrome.runtime?.getManifest?.().version ?? '2.5.0';

  return (
    <div className={styles.viewport}>
      <div className={styles.window}>
        <aside className={styles.sidebar} aria-label={t('Settings sections', 'Разделы настроек')}>
          <div className={styles.brand}>
            <img src={brandIconUrl} alt="" className={styles.brandIcon} />
            <div className={styles.brandMeta}>
              <span className={styles.brandName}>Brave+</span>
              <span className={styles.brandTag}>{presetMeta?.name ?? 'Liquid Glass'}</span>
            </div>
          </div>

          <nav className={styles.nav}>
            {CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.navItem}
                aria-current={active === item.id ? 'page' : undefined}
                onClick={() => selectSection(item.id)}
              >
                <span
                  className={styles.navBadge}
                  style={{ background: item.color }}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span>{item.label[locale]}</span>
              </button>
            ))}
          </nav>

          <div className={styles.sidebarFooter}>
            <span>{t(`Version ${version}`, `Версия ${version}`)}</span>
            <span>MV3</span>
          </div>
        </aside>

        <main className={styles.content}>
          {showWelcome && (
            <div className={styles.welcomeBanner} role="status">
              <div className={styles.welcomeText}>
                <span className={styles.welcomeTitle}>
                  {t('Welcome to Brave+', 'Добро пожаловать в Brave+')}
                </span>
                <span className={styles.welcomeDesc}>
                  {t(
                    'All tools are ready to go. Customize toolbars and visual style below — changes apply live across every open tab.',
                    'Все функции уже готовы к работе. Настройте панели и стиль под себя — изменения применяются мгновенно во всех открытых вкладках.',
                  )}
                </span>
              </div>
              <Button
                variant="ghost"
                aria-label={t('Dismiss welcome banner', 'Скрыть приветствие')}
                onClick={() => setShowWelcome(false)}
              >
                <X size={15} />
              </Button>
            </div>
          )}

          <header className={styles.pageHeader}>
            <div>
              <h1 className={styles.pageTitle}>{current.label[locale]}</h1>
              <p className={styles.pageSubtitle}>{current.subtitle[locale]}</p>
            </div>
            <div className={styles.headerRight}>
              <div
                className={styles.langSwitch}
                role="group"
                aria-label={t('Interface language', 'Язык интерфейса')}
              >
                <button
                  type="button"
                  className={styles.langBtn}
                  aria-pressed={locale === 'en'}
                  onClick={() => patch({ appearance: { locale: 'en' } })}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={styles.langBtn}
                  aria-pressed={locale === 'ru'}
                  onClick={() => patch({ appearance: { locale: 'ru' } })}
                >
                  RU
                </button>
              </div>
              {loaded && (
                <span
                  className={styles.syncPill}
                  title={t(
                    'Settings sync automatically via chrome.storage.sync',
                    'Настройки синхронизируются через chrome.storage.sync',
                  )}
                >
                  <CheckCircle2 size={13} strokeWidth={2.2} />
                  {t('Synced', 'Синхронизировано')}
                </span>
              )}
            </div>
          </header>

          <div key={active} className={styles.sectionBody}>
            {active === 'images' && <ImagesSection settings={settings} patch={patch} />}
            {active === 'text' && <TextSection settings={settings} patch={patch} />}
            {active === 'video' && <VideoSection settings={settings} patch={patch} />}
            {active === 'ai' && <AiSection settings={settings} patch={patch} />}
            {active === 'spell' && <SpellSection settings={settings} patch={patch} />}
            {active === 'tabs' && <TabsSection settings={settings} patch={patch} />}
            {active === 'search' && <SearchSection settings={settings} patch={patch} />}
            {active === 'appearance' && <AppearanceSection settings={settings} patch={patch} />}
            {active === 'backup' && (
              <BackupSection locale={locale} onImported={replace} reset={reset} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
