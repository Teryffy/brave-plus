import {
  Clock,
  Copy,
  Globe,
  Hash,
  Search,
  Sparkles,
  TextCursorInput,
  TimerOff,
} from 'lucide-react';
import { Select } from '@/components/Select';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Slider } from '@/components/Slider';
import { Toggle } from '@/components/Toggle';
import { getAiProvider } from '@/services/ai/providers';
import type { Settings, SettingsPatch } from '@/storage/schema';
import { createTranslator } from '@/utils/i18n';
import { LANGUAGES } from '@/utils/language';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

export function TextSection({ settings, patch }: Props) {
  const t = createTranslator(settings.appearance.locale);
  const txt = settings.textTools;
  const disabled = !txt.enabled;
  const provider = getAiProvider(settings.ai.provider);

  const targetOptions = [
    { value: 'auto', label: t('Auto (browser language)', 'Авто (язык браузера)') },
    ...LANGUAGES.map((l) => ({ value: l.code, label: l.name })),
  ];

  return (
    <div className={styles.stack}>
      <SettingGroup title={t('Text Selection Toolbar', 'Панель выделения текста')}>
        <SettingRow
          label={t('Enable Text Tools', 'Включить Text Tools')}
          description={t(
            'Floating toolbar when you highlight text on any webpage',
            'Плавающая панель при выделении текста на любых веб-страницах',
          )}
          control={
            <Toggle
              checked={txt.enabled}
              onChange={(enabled) => patch({ textTools: { enabled } })}
              ariaLabel={t('Enable text selection toolbar', 'Включить панель выделения текста')}
            />
          }
        />
        <SettingRow
          label={t('Copy', 'Копировать')}
          description={t(
            'Copies the selected snippet in a single click',
            'Копирует выделенный фрагмент одним нажатием',
          )}
          icon={<Copy size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.copy}
              disabled={disabled}
              onChange={(copy) => patch({ textTools: { copy } })}
              ariaLabel={t('Copy text button', 'Кнопка копирования текста')}
            />
          }
        />
        <SettingRow
          label="Google"
          description={t(
            'Opens Google Search for the selected text next to the current tab',
            'Открывает поиск Google по выделенному тексту рядом с текущей вкладкой',
          )}
          icon={<Search size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.google}
              disabled={disabled}
              onChange={(google) => patch({ textTools: { google } })}
              ariaLabel={t('Google search button', 'Кнопка поиска Google')}
            />
          }
        />
      </SettingGroup>

      <SettingGroup title={t('More Menu “…” (Popover)', 'Меню «…» (Popover)')}>
        <SettingRow
          label={t('Inline Translation inside Popover', 'Перевод внутри Popover')}
          description={t(
            'Instant translation right in the popover with no redirects or extra tabs',
            'Мгновенный перевод прямо в окне без переходов и новых вкладок',
          )}
          icon={<Globe size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.translate}
              disabled={disabled}
              onChange={(translate) => patch({ textTools: { translate } })}
              ariaLabel={t('Translate button', 'Кнопка перевода')}
            />
          }
        />
        <SettingRow
          label={t('Default Target Language', 'Язык перевода по умолчанию')}
          description={t(
            'If the text is already in this language, translation automatically flips between English and Russian',
            'Если текст уже на этом языке, перевод автоматически переключится на английский/русский',
          )}
          disabled={disabled || !txt.translate}
          control={
            <Select
              value={txt.translateTarget}
              options={targetOptions}
              disabled={disabled || !txt.translate}
              ariaLabel={t('Translation target language', 'Язык перевода')}
              onChange={(translateTarget) => patch({ textTools: { translateTarget } })}
            />
          }
        />
        <SettingRow
          label={t('Ask AI', 'Спросить ИИ')}
          description={
            settings.ai.mode === 'inline'
              ? t(
                  'Answers directly inside the Popover with optional follow-up questions',
                  'Отвечает прямо внутри Popover с возможностью задать свой вопрос',
                )
              : t(
                  `Opens ${provider.name} in a new tab (mode can be changed in the AI tab)`,
                  `Открывает ${provider.name} в новой вкладке (режим настраивается в разделе «ИИ»)`,
                )
          }
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.ai}
              disabled={disabled}
              onChange={(ai) => patch({ textTools: { ai } })}
              ariaLabel={t('Ask AI button', 'Кнопка Спросить ИИ')}
            />
          }
        />
      </SettingGroup>

      <SettingGroup title={t('Trigger & Timing Tuning', 'Тонкая настройка появления')}>
        <SettingRow
          label={t('Show Delay', 'Задержка появления')}
          description={t(
            'Pause after highlighting text before showing the toolbar',
            'Пауза после выделения текста перед показом панели',
          )}
          icon={<Clock size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={txt.showDelay}
              min={0}
              max={500}
              step={20}
              suffix={t(' ms', ' мс')}
              disabled={disabled}
              ariaLabel={t('Text Tools show delay', 'Задержка появления Text Tools')}
              onChange={(showDelay) => patch({ textTools: { showDelay } })}
            />
          }
        />
        <SettingRow
          label={t('Hide Delay', 'Задержка скрытия')}
          description={t(
            'How long the toolbar stays visible after clearing the selection',
            'Сколько панель остаётся на экране после снятия выделения',
          )}
          icon={<TimerOff size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={txt.hideDelay}
              min={0}
              max={1500}
              step={20}
              suffix={t(' ms', ' мс')}
              disabled={disabled}
              ariaLabel={t('Text Tools hide delay', 'Задержка скрытия Text Tools')}
              onChange={(hideDelay) => patch({ textTools: { hideDelay } })}
            />
          }
        />
        <SettingRow
          label={t('Minimum Selection Length', 'Минимальная длина выделения')}
          description={t(
            'Avoid showing the toolbar when accidentally highlighting 1–2 characters',
            'Не показывать панель при случайном выделении 1–2 символов',
          )}
          icon={<Hash size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={txt.minLength}
              min={1}
              max={20}
              step={1}
              suffix={t(' chars', ' симв.')}
              disabled={disabled}
              ariaLabel={t('Minimum selection length', 'Минимальная длина выделенного текста')}
              onChange={(minLength) => patch({ textTools: { minLength } })}
            />
          }
        />
        <SettingRow
          label={t('Show Inside Text Inputs', 'Показывать в полях ввода')}
          description={t(
            'Trigger the toolbar when selecting text inside input and textarea fields',
            'Активировать панель при выделении текста внутри input и textarea',
          )}
          icon={<TextCursorInput size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.showInInputs}
              disabled={disabled}
              onChange={(showInInputs) => patch({ textTools: { showInInputs } })}
              ariaLabel={t(
                'Show toolbar in text inputs',
                'Показывать панель выделения в полях ввода',
              )}
            />
          }
        />
      </SettingGroup>
    </div>
  );
}
