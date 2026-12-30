import {
  Bell,
  Droplets,
  Monitor,
  Moon,
  Sparkles,
  SquareRoundCorner,
  Sun,
  Type,
} from 'lucide-react';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Slider } from '@/components/Slider';
import { Toggle } from '@/components/Toggle';
import { ACCENT_COLORS, STYLE_PRESETS } from '@/storage/presets';
import type { RadiusScale, Settings, SettingsPatch, ThemePreference } from '@/storage/schema';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const THEME_OPTIONS: readonly SegmentOption<ThemePreference>[] = [
  { value: 'system', label: 'Системная', icon: <Monitor size={14} strokeWidth={1.8} /> },
  { value: 'light', label: 'Светлая', icon: <Sun size={14} strokeWidth={1.8} /> },
  { value: 'dark', label: 'Тёмная', icon: <Moon size={14} strokeWidth={1.8} /> },
];

const RADIUS_OPTIONS: readonly SegmentOption<RadiusScale>[] = [
  { value: 'compact', label: 'Строгие' },
  { value: 'normal', label: 'Стандарт' },
  { value: 'round', label: 'Капсулы' },
];

export function AppearanceSection({ settings, patch }: Props) {
  const { appearance } = settings;

  return (
    <div className={styles.stack}>
      <SettingGroup title="Пресеты стиля (9 тем оформления)">
        <SettingRow
          label="Выберите стиль интерфейса"
          description="Мгновенно меняет оформление страницы настроек и всех всплывающих панелей на любых сайтах"
          stacked
        >
          <div className={styles.presetGrid} role="group" aria-label="Пресеты оформления">
            {STYLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={styles.presetCard}
                aria-pressed={appearance.preset === preset.id}
                onClick={() => patch({ appearance: { preset: preset.id } })}
              >
                <div className={styles.presetThumb} style={{ background: preset.preview.bg }}>
                  <div
                    className={styles.presetSurface}
                    style={{
                      background: preset.preview.surface,
                      border: `1px solid ${preset.preview.border}`,
                      borderRadius: preset.preview.radius,
                    }}
                  >
                    <span
                      className={styles.presetDot}
                      style={{ background: preset.preview.accent }}
                    />
                    <span className={styles.presetBars}>
                      <span className={styles.presetBar} style={{ width: '76%' }} />
                      <span className={styles.presetBar} style={{ width: '48%' }} />
                    </span>
                  </div>
                </div>
                <div>
                  <div className={styles.presetName}>{preset.name}</div>
                  <div className={styles.presetTag}>{preset.tagline}</div>
                </div>
              </button>
            ))}
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Цвета и свет/тьма">
        <SettingRow
          label="Режим темы"
          description="Автоматически подстраивается под систему или фиксируется на светлой/тёмной"
          control={
            <SegmentedControl
              value={appearance.theme}
              options={THEME_OPTIONS}
              ariaLabel="Выбор цветовой темы"
              onChange={(theme) => patch({ appearance: { theme } })}
            />
          }
        />
        <SettingRow
          label="Акцентный цвет"
          description="Можно оставить фирменный цвет пресета или выбрать свой"
          control={
            <div className={styles.swatchRow} role="group" aria-label="Акцентный цвет">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={styles.swatch}
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={appearance.accent === c.id}
                  onClick={() => patch({ appearance: { accent: c.id } })}
                >
                  <span className={styles.swatchInner} style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          }
        />
      </SettingGroup>

      <SettingGroup title="Тонкая настройка материалов и анимаций">
        <SettingRow
          label="Интенсивность размытия (Blur)"
          description="Сила эффекта матового стекла на панелях и окнах"
          icon={<Droplets size={17} strokeWidth={1.75} />}
          control={
            <Slider
              value={appearance.blurStrength}
              min={0}
              max={40}
              step={2}
              suffix=" px"
              ariaLabel="Сила размытия фона"
              onChange={(blurStrength) => patch({ appearance: { blurStrength } })}
            />
          }
        />
        <SettingRow
          label="Скругление углов"
          description="Определяет форму карточек, кнопок и всплывающих панелей"
          icon={<SquareRoundCorner size={17} strokeWidth={1.75} />}
          control={
            <SegmentedControl
              value={appearance.radiusScale}
              options={RADIUS_OPTIONS}
              ariaLabel="Скругление углов"
              onChange={(radiusScale) => patch({ appearance: { radiusScale } })}
            />
          }
        />
        <SettingRow
          label="Масштаб текста"
          description="Размер шрифта в настройках и всплывающих ответах"
          icon={<Type size={17} strokeWidth={1.75} />}
          control={
            <Slider
              value={appearance.fontScale}
              min={90}
              max={115}
              step={5}
              suffix="%"
              ariaLabel="Масштаб шрифта"
              onChange={(fontScale) => patch({ appearance: { fontScale } })}
            />
          }
        />
        <SettingRow
          label="Spring-анимации"
          description="Плавное масштабирование, blur и переходы всех всплывающих панелей"
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={appearance.animations}
              onChange={(animations) => patch({ appearance: { animations } })}
              ariaLabel="Включить spring-анимации"
            />
          }
        />
        <SettingRow
          label="Всплывающие уведомления (Тосты)"
          description="Показывать подтверждения вроде «Скопировано» и «Изображение загружается»"
          icon={<Bell size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={appearance.showToasts}
              onChange={(showToasts) => patch({ appearance: { showToasts } })}
              ariaLabel="Показывать тост-уведомления"
            />
          }
        />
      </SettingGroup>
    </div>
  );
}
