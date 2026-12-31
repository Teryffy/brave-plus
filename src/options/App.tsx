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
  label: string;
  subtitle: string;
  color: string;
  icon: ReactNode;
}

const CATEGORIES: readonly NavCategory[] = [
  {
    id: 'images',
    label: 'Изображения',
    subtitle: 'Задержка наведения, Google Lens, скачивание, OCR и копирование',
    color: 'linear-gradient(180deg, #409cff, #007aff)',
    icon: <ImageIcon size={15} strokeWidth={1.9} />,
  },
  {
    id: 'text',
    label: 'Выделение текста',
    subtitle: 'Плавающая панель, мгновенный перевод внутри Popover и поиск',
    color: 'linear-gradient(180deg, #6e6ce8, #5856d6)',
    icon: <Type size={15} strokeWidth={1.9} />,
  },
  {
    id: 'video',
    label: 'Видео',
    subtitle: 'Автоматический Picture-in-Picture для YouTube, Twitch, Kick и Vimeo',
    color: 'linear-gradient(180deg, #ff5e62, #ff2d55)',
    icon: <PictureInPicture2 size={15} strokeWidth={1.9} />,
  },
  {
    id: 'ai',
    label: 'ИИ',
    subtitle: 'Мгновенные ответы ИИ прямо в Popover, свой API-ключ или веб-чат',
    color: 'linear-gradient(180deg, #c66cff, #af52de)',
    icon: <Sparkles size={15} strokeWidth={1.9} />,
  },
  {
    id: 'spell',
    label: 'Исправление (T9)',
    subtitle: 'Умные подсказки по ПКМ через LanguageTool и личный словарь',
    color: 'linear-gradient(180deg, #4cd964, #28a745)',
    icon: <SpellCheck size={15} strokeWidth={1.9} />,
  },
  {
    id: 'tabs',
    label: 'Вкладки',
    subtitle: 'Smart Tab Return — возврат на последнюю активную вкладку или вкладку-источник',
    color: 'linear-gradient(180deg, #5ac8fa, #30b0c7)',
    icon: <Layers size={15} strokeWidth={1.9} />,
  },
  {
    id: 'search',
    label: 'Умный поиск',
    subtitle: 'Автоисправление раскладки (пщщпду → google.com), история и перевод',
    color: 'linear-gradient(180deg, #ffb340, #ff9500)',
    icon: <Compass size={15} strokeWidth={1.9} />,
  },
  {
    id: 'appearance',
    label: 'Стили и темы',
    subtitle: '9 пресетов дизайна, цвета, размытие стекла, скругления и анимации',
    color: 'linear-gradient(180deg, #ff6482, #e03c68)',
    icon: <Palette size={15} strokeWidth={1.9} />,
  },
  {
    id: 'backup',
    label: 'Бэкап и перенос',
    subtitle: 'Сохранение всех настроек в .json файл, импорт перетаскиванием и сброс',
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
  const version = chrome.runtime?.getManifest?.().version ?? '2.3.0';

  return (
    <div className={styles.viewport}>
      <div className={styles.window}>
        <aside className={styles.sidebar} aria-label="Разделы настроек">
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
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className={styles.sidebarFooter}>
            <span>Версия {version}</span>
            <span>MV3</span>
          </div>
        </aside>

        <main className={styles.content}>
          {showWelcome && (
            <div className={styles.welcomeBanner} role="status">
              <div className={styles.welcomeText}>
                <span className={styles.welcomeTitle}>Добро пожаловать в Brave+</span>
                <span className={styles.welcomeDesc}>
                  Все функции уже готовы к работе. Настройте панели и стиль под себя — изменения
                  применяются мгновенно во всех открытых вкладках.
                </span>
              </div>
              <Button
                variant="ghost"
                aria-label="Скрыть приветствие"
                onClick={() => setShowWelcome(false)}
              >
                <X size={15} />
              </Button>
            </div>
          )}

          <header className={styles.pageHeader}>
            <div>
              <h1 className={styles.pageTitle}>{current.label}</h1>
              <p className={styles.pageSubtitle}>{current.subtitle}</p>
            </div>
            {loaded && (
              <span
                className={styles.syncPill}
                title="Настройки синхронизируются через chrome.storage.sync"
              >
                <CheckCircle2 size={13} strokeWidth={2.2} />
                Синхронизировано
              </span>
            )}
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
            {active === 'backup' && <BackupSection onImported={replace} reset={reset} />}
          </div>
        </main>
      </div>
    </div>
  );
}
