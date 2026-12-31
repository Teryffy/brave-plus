import { useEffect, useState } from 'react';
import { Gauge, PictureInPicture2, Trash2, Tv, X } from 'lucide-react';
import { Notice } from '@/components/Notice';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import type { Settings, SettingsPatch } from '@/storage/schema';
import {
  clearSiteVideoSpeeds,
  getSiteVideoSpeeds,
  removeSiteVideoSpeed,
  watchSiteVideoSpeeds,
  type VideoSiteSpeeds,
} from '@/storage/videoSpeeds';
import { createTranslator } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const PLATFORMS = ['YouTube', 'Twitch', 'Kick', 'Vimeo'];

export function VideoSection({ settings, patch }: Props) {
  const t = createTranslator(settings.appearance.locale);
  const [siteSpeeds, setSiteSpeeds] = useState<VideoSiteSpeeds>({});

  useEffect(() => {
    let active = true;
    void getSiteVideoSpeeds().then((speeds) => {
      if (active) setSiteSpeeds(speeds);
    });
    const unwatch = watchSiteVideoSpeeds((next) => {
      if (active) setSiteSpeeds(next);
    });
    return () => {
      active = false;
      unwatch();
    };
  }, []);

  const speedEntries = Object.entries(siteSpeeds).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className={styles.stack}>
      <SettingGroup title={t('Picture-in-Picture & Playback', 'Picture-in-Picture и видео')}>
        <SettingRow
          label={t('Automatic Picture-in-Picture', 'Автоматический Picture-in-Picture')}
          description={t(
            'Opens a floating mini-player when you switch tabs and closes it automatically when you return',
            'Включает мини-плеер при переключении вкладки и автоматически закрывает его при возврате',
          )}
          icon={<PictureInPicture2 size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.video.autoPip}
              onChange={(autoPip) => patch({ video: { autoPip } })}
              ariaLabel={t('Automatic Picture-in-Picture', 'Автоматический Picture-in-Picture')}
            />
          }
        />
        <SettingRow
          label={t('Remember Video Speed per Site', 'Запоминать скорость видео по сайтам')}
          description={t(
            'Silently saves your playback speed per website whenever you change it in the player and restores it automatically (e.g. YouTube 1.5×, Twitch 1×)',
            'Тихо запоминает скорость воспроизведения для каждого сайта при смене в плеере и автоматически применяет её снова (например, YouTube 1.5×, Twitch 1×)',
          )}
          icon={<Gauge size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.video.rememberSpeedBySite}
              onChange={(rememberSpeedBySite) => patch({ video: { rememberSpeedBySite } })}
              ariaLabel={t('Remember video speed per site', 'Запоминать скорость видео по сайтам')}
            />
          }
        />
        <SettingRow
          label={t('Saved Per-Site Speeds', 'Сохранённые скорости по сайтам')}
          description={
            speedEntries.length > 0
              ? t(
                  `Saved sites: ${speedEntries.length}. Change speed in any site's video player to update it automatically.`,
                  `Запомнено сайтов: ${speedEntries.length}. Меняйте скорость прямо в плеере сайта — она обновится автоматически.`,
                )
              : t(
                  'Empty so far — change playback speed on any video (e.g. YouTube) and the site will appear here.',
                  'Пока пусто — измените скорость в плеере любого видео (например на YouTube), и сайт появится здесь.',
                )
          }
          stacked
          control={
            speedEntries.length > 0 ? (
              <button
                type="button"
                className={styles.chip}
                onClick={() => void clearSiteVideoSpeeds()}
              >
                <Trash2 size={13} />
                {t('Clear all', 'Очистить все')}
              </button>
            ) : undefined
          }
        >
          {speedEntries.length > 0 && (
            <div className={styles.siteRankList}>
              {speedEntries.map(([host, rate]) => (
                <span key={host} className={styles.wordChip}>
                  <span>{host}</span>
                  <span className={styles.siteRankNum}>{rate}×</span>
                  <button
                    type="button"
                    className={styles.wordRemove}
                    title={t(
                      `Remove saved speed for ${host}`,
                      `Удалить сохранённую скорость для ${host}`,
                    )}
                    aria-label={t(`Remove ${host}`, `Удалить ${host}`)}
                    onClick={() => void removeSiteVideoSpeed(host)}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </SettingRow>
        <SettingRow
          label={t('Supported Video Sites (Auto-PiP)', 'Поддерживаемые видеосервисы (Auto-PiP)')}
          description={t(
            'Automatic PiP triggers only on these video platforms',
            'Автоматический режим PiP активируется только на этих площадках',
          )}
          icon={<Tv size={17} strokeWidth={1.75} />}
          stacked
        >
          <div className={styles.chipGrid}>
            {PLATFORMS.map((name) => (
              <span key={name} className={styles.badgePill}>
                <span
                  className={`${styles.statusDot} ${styles.statusDotActive}`}
                  aria-hidden="true"
                />
                {name}
              </span>
            ))}
          </div>
        </SettingRow>
      </SettingGroup>

      <Notice
        title={t(
          'Chromium Security Note & Quick Shortcut',
          'Ограничение безопасности Chromium и быстрая клавиша',
        )}
        tone="info"
      >
        {settings.appearance.locale === 'ru' ? (
          <>
            Brave+ использует системный обработчик <code>MediaSession (enterpictureinpicture)</code>{' '}
            и отслеживание переключения вкладок. Если браузер ограничивает автозапуск PiP на сайте,
            разрешите «Автоматическая картинка в картинке» в настройках сайта (иконка слева от
            адресной строки) или используйте сочетание{' '}
            <span className={styles.kbd}>Alt + Shift + P</span> — оно работает на любом сайте.
          </>
        ) : (
          <>
            Brave+ uses Chromium&apos;s native <code>MediaSession (enterpictureinpicture)</code>{' '}
            handler along with tab-switch tracking. If your browser blocks automatic PiP on a site,
            allow &ldquo;Automatic picture-in-picture&rdquo; in Site Settings (icon left of the
            address bar), or press <span className={styles.kbd}>Alt + Shift + P</span> to toggle PiP
            on any site.
          </>
        )}
      </Notice>
    </div>
  );
}
