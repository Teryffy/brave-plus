import { useEffect, useState } from 'react';
import { Camera, Gauge, PictureInPicture2, Trash2, Tv, X } from 'lucide-react';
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
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const PLATFORMS = ['YouTube', 'Twitch', 'Kick', 'Vimeo'];

export function VideoSection({ settings, patch }: Props) {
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
      <SettingGroup title="Picture-in-Picture и видео">
        <SettingRow
          label="Автоматический Picture-in-Picture"
          description="Включает мини-плеер при переключении вкладки и автоматически закрывает его при возврате"
          icon={<PictureInPicture2 size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.video.autoPip}
              onChange={(autoPip) => patch({ video: { autoPip } })}
              ariaLabel="Автоматический Picture-in-Picture"
            />
          }
        />
        <SettingRow
          label="Видео-усилитель при наведении"
          description="Компактная панель на видео: скриншот чистого кадра (клик — буфер, Shift+клик — PNG), скорость 0.25×–4× и буст громкости до 300%"
          icon={<Camera size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.video.enhancer}
              onChange={(enhancer) => patch({ video: { enhancer } })}
              ariaLabel="Включить видео-усилитель при наведении"
            />
          }
        />
        <SettingRow
          label="Запоминать скорость видео по сайтам"
          description="Автоматически применяет последнюю выбранную скорость отдельно для каждого сайта (например, YouTube 1.5×, Twitch 1×)"
          icon={<Gauge size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.video.rememberSpeedBySite}
              onChange={(rememberSpeedBySite) => patch({ video: { rememberSpeedBySite } })}
              ariaLabel="Запоминать скорость видео по сайтам"
            />
          }
        />
        <SettingRow
          label="Сохранённые скорости по сайтам"
          description={
            speedEntries.length > 0
              ? `Запомнено сайтов: ${speedEntries.length}. Меняйте скорость на любом видео через панель при наведении.`
              : 'Пока пусто — измените скорость на видео (например на YouTube), и сайт появится здесь.'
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
                Очистить все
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
                    title={`Удалить сохранённую скорость для ${host}`}
                    aria-label={`Удалить ${host}`}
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
          label="Поддерживаемые видеосервисы (Auto-PiP)"
          description="Автоматический режим PiP активируется только на этих площадках"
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

      <Notice title="Ограничение безопасности Chromium и быстрая клавиша" tone="info">
        Brave+ использует системный обработчик <code>MediaSession (enterpictureinpicture)</code> и
        отслеживание переключения вкладок. Если браузер ограничивает автозапуск PiP на сайте,
        разрешите «Автоматическая картинка в картинке» в настройках сайта (иконка слева от адресной
        строки) или используйте сочетание <span className={styles.kbd}>Alt + Shift + P</span> — оно
        работает на любом сайте.
      </Notice>
    </div>
  );
}
