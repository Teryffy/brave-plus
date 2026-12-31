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
import { LANGUAGES } from '@/utils/language';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const TARGET_OPTIONS = [
  { value: 'auto', label: 'Авто (язык браузера)' },
  ...LANGUAGES.map((l) => ({ value: l.code, label: l.name })),
];

export function TextSection({ settings, patch }: Props) {
  const txt = settings.textTools;
  const disabled = !txt.enabled;
  const provider = getAiProvider(settings.ai.provider);

  return (
    <div className={styles.stack}>
      <SettingGroup title="Панель выделения текста">
        <SettingRow
          label="Включить Text Tools"
          description="Плавающая панель при выделении текста на любых веб-страницах"
          control={
            <Toggle
              checked={txt.enabled}
              onChange={(enabled) => patch({ textTools: { enabled } })}
              ariaLabel="Включить панель выделения текста"
            />
          }
        />
        <SettingRow
          label="Копировать"
          description="Копирует выделенный фрагмент одним нажатием"
          icon={<Copy size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.copy}
              disabled={disabled}
              onChange={(copy) => patch({ textTools: { copy } })}
              ariaLabel="Кнопка копирования текста"
            />
          }
        />
        <SettingRow
          label="Google"
          description="Открывает поиск Google по выделенному тексту рядом с текущей вкладкой"
          icon={<Search size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.google}
              disabled={disabled}
              onChange={(google) => patch({ textTools: { google } })}
              ariaLabel="Кнопка поиска Google"
            />
          }
        />
      </SettingGroup>

      <SettingGroup title="Меню «…» (Popover)">
        <SettingRow
          label="Перевод внутри Popover"
          description="Мгновенный перевод прямо в окне без переходов и новых вкладок"
          icon={<Globe size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.translate}
              disabled={disabled}
              onChange={(translate) => patch({ textTools: { translate } })}
              ariaLabel="Кнопка перевода"
            />
          }
        />
        <SettingRow
          label="Язык перевода по умолчанию"
          description="Если текст уже на этом языке, перевод автоматически переключится на английский/русский"
          disabled={disabled || !txt.translate}
          control={
            <Select
              value={txt.translateTarget}
              options={TARGET_OPTIONS}
              disabled={disabled || !txt.translate}
              ariaLabel="Язык перевода"
              onChange={(translateTarget) => patch({ textTools: { translateTarget } })}
            />
          }
        />
        <SettingRow
          label="Спросить ИИ"
          description={
            settings.ai.mode === 'inline'
              ? 'Отвечает прямо внутри Popover с возможностью задать свой вопрос'
              : `Открывает ${provider.name} в новой вкладке (режим настраивается в разделе «ИИ»)`
          }
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.ai}
              disabled={disabled}
              onChange={(ai) => patch({ textTools: { ai } })}
              ariaLabel="Кнопка Спросить ИИ"
            />
          }
        />
      </SettingGroup>

      <SettingGroup title="Тонкая настройка появления">
        <SettingRow
          label="Задержка появления"
          description="Пауза после выделения текста перед показом панели"
          icon={<Clock size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={txt.showDelay}
              min={0}
              max={500}
              step={20}
              suffix=" мс"
              disabled={disabled}
              ariaLabel="Задержка появления Text Tools"
              onChange={(showDelay) => patch({ textTools: { showDelay } })}
            />
          }
        />
        <SettingRow
          label="Задержка скрытия"
          description="Сколько панель остаётся на экране после снятия выделения"
          icon={<TimerOff size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={txt.hideDelay}
              min={0}
              max={1500}
              step={20}
              suffix=" мс"
              disabled={disabled}
              ariaLabel="Задержка скрытия Text Tools"
              onChange={(hideDelay) => patch({ textTools: { hideDelay } })}
            />
          }
        />
        <SettingRow
          label="Минимальная длина выделения"
          description="Не показывать панель при случайном выделении 1–2 символов"
          icon={<Hash size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={txt.minLength}
              min={1}
              max={20}
              step={1}
              suffix=" симв."
              disabled={disabled}
              ariaLabel="Минимальная длина выделенного текста"
              onChange={(minLength) => patch({ textTools: { minLength } })}
            />
          }
        />
        <SettingRow
          label="Показывать в полях ввода"
          description="Активировать панель при выделении текста внутри input и textarea"
          icon={<TextCursorInput size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={txt.showInInputs}
              disabled={disabled}
              onChange={(showInInputs) => patch({ textTools: { showInInputs } })}
              ariaLabel="Показывать панель выделения в полях ввода"
            />
          }
        />
      </SettingGroup>
    </div>
  );
}
