import { ArrowRight, Layers } from 'lucide-react';
import { RadioList, type RadioOption } from '@/components/RadioList';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import type { Settings, SettingsPatch, TabReturnMode } from '@/storage/schema';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const MODE_OPTIONS: readonly RadioOption<TabReturnMode>[] = [
  {
    value: 'last-active',
    title: 'Возвращаться на последнюю активную вкладку',
    subtitle: 'Переключает на вкладку, которую вы просматривали непосредственно перед текущей',
    badge: 'Рекомендуется',
  },
  {
    value: 'source',
    title: 'Возвращаться на вкладку-источник',
    subtitle:
      'Возвращает на вкладку, из которой была открыта текущая (цепочка закрытий поддерживается)',
  },
  {
    value: 'default',
    title: 'Стандартное поведение браузера',
    subtitle: 'Оставляет нативный порядок переключения вкладок Chromium без изменений',
  },
];

export function TabsSection({ settings, patch }: Props) {
  const disabled = !settings.tabs.smartReturn;

  return (
    <div className={styles.stack}>
      <SettingGroup title="Smart Tab Return">
        <SettingRow
          label="Smart Tab Return"
          description="После закрытия вкладки возвращает вас на ту вкладку, с которой вы пришли"
          icon={<Layers size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.tabs.smartReturn}
              onChange={(smartReturn) => patch({ tabs: { smartReturn } })}
              ariaLabel="Включить Smart Tab Return"
            />
          }
        />
        <SettingRow label="Как это работает" stacked>
          <div className={styles.flowBox}>
            <span className={styles.flowStep}>Вкладка #2: YouTube</span>
            <ArrowRight size={14} aria-hidden="true" />
            <span className={styles.flowStep}>Открыта #10: Google</span>
            <ArrowRight size={14} aria-hidden="true" />
            <span className={styles.flowStep}>Закрытие #10</span>
            <ArrowRight size={14} aria-hidden="true" />
            <span className={`${styles.flowStep} ${styles.flowStepHighlight}`}>
              Возврат на #2: YouTube
            </span>
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Режим возврата">
        <RadioList
          value={settings.tabs.mode}
          options={MODE_OPTIONS}
          disabled={disabled}
          ariaLabel="Режим Smart Tab Return"
          onChange={(mode) => patch({ tabs: { mode } })}
        />
      </SettingGroup>
    </div>
  );
}
