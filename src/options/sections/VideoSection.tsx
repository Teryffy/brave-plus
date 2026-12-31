import { Camera, PictureInPicture2, Tv } from 'lucide-react';
import { Notice } from '@/components/Notice';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import type { Settings, SettingsPatch } from '@/storage/schema';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const PLATFORMS = ['YouTube', 'Twitch', 'Kick', 'Vimeo'];

export function VideoSection({ settings, patch }: Props) {
  return (
    <div className={styles.stack}>
      <SettingGroup title="Picture-in-Picture">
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
          label="Поддерживаемые видеосервисы"
          description="Автоматический режим активируется только на этих площадках"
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
