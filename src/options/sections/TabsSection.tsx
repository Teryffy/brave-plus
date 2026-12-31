import { ArrowRight, Layers } from 'lucide-react';
import { RadioList, type RadioOption } from '@/components/RadioList';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import type { Settings, SettingsPatch, TabReturnMode } from '@/storage/schema';
import { createTranslator } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

export function TabsSection({ settings, patch }: Props) {
  const t = createTranslator(settings.appearance.locale);
  const disabled = !settings.tabs.smartReturn;

  const modeOptions: readonly RadioOption<TabReturnMode>[] = [
    {
      value: 'last-active',
      title: t('Return to last active tab', 'Возвращаться на последнюю активную вкладку'),
      subtitle: t(
        'Switches back to the tab you were viewing right before the current one',
        'Переключает на вкладку, которую вы просматривали непосредственно перед текущей',
      ),
      badge: t('Recommended', 'Рекомендуется'),
    },
    {
      value: 'source',
      title: t('Return to opener tab', 'Возвращаться на вкладку-источник'),
      subtitle: t(
        'Returns to the tab that opened the current one (supports closing chains)',
        'Возвращает на вкладку, из которой была открыта текущая (цепочка закрытий поддерживается)',
      ),
    },
    {
      value: 'default',
      title: t('Default browser behavior', 'Стандартное поведение браузера'),
      subtitle: t(
        'Keeps Chromium’s native tab-closing order unchanged',
        'Оставляет нативный порядок переключения вкладок Chromium без изменений',
      ),
    },
  ];

  return (
    <div className={styles.stack}>
      <SettingGroup title="Smart Tab Return">
        <SettingRow
          label="Smart Tab Return"
          description={t(
            'When you close a tab, jump right back to the tab you came from',
            'После закрытия вкладки возвращает вас на ту вкладку, с которой вы пришли',
          )}
          icon={<Layers size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.tabs.smartReturn}
              onChange={(smartReturn) => patch({ tabs: { smartReturn } })}
              ariaLabel={t('Enable Smart Tab Return', 'Включить Smart Tab Return')}
            />
          }
        />
        <SettingRow label={t('How it works', 'Как это работает')} stacked>
          <div className={styles.flowBox}>
            <span className={styles.flowStep}>{t('Tab #2: YouTube', 'Вкладка #2: YouTube')}</span>
            <ArrowRight size={14} aria-hidden="true" />
            <span className={styles.flowStep}>
              {t('Opened #10: Google', 'Открыта #10: Google')}
            </span>
            <ArrowRight size={14} aria-hidden="true" />
            <span className={styles.flowStep}>{t('Close #10', 'Закрытие #10')}</span>
            <ArrowRight size={14} aria-hidden="true" />
            <span className={`${styles.flowStep} ${styles.flowStepHighlight}`}>
              {t('Back to #2: YouTube', 'Возврат на #2: YouTube')}
            </span>
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('Return Mode', 'Режим возврата')}>
        <RadioList
          value={settings.tabs.mode}
          options={modeOptions}
          disabled={disabled}
          ariaLabel={t('Smart Tab Return mode', 'Режим Smart Tab Return')}
          onChange={(mode) => patch({ tabs: { mode } })}
        />
      </SettingGroup>
    </div>
  );
}
