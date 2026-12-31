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
import { createTranslator } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

export function AppearanceSection({ settings, patch }: Props) {
  const { appearance } = settings;
  const locale = appearance.locale;
  const t = createTranslator(locale);

  const themeOptions: readonly SegmentOption<ThemePreference>[] = [
    {
      value: 'system',
      label: t('System', 'Системная'),
      icon: <Monitor size={14} strokeWidth={1.8} />,
    },
    { value: 'light', label: t('Light', 'Светлая'), icon: <Sun size={14} strokeWidth={1.8} /> },
    { value: 'dark', label: t('Dark', 'Тёмная'), icon: <Moon size={14} strokeWidth={1.8} /> },
  ];

  const radiusOptions: readonly SegmentOption<RadiusScale>[] = [
    { value: 'compact', label: t('Sharp', 'Строгие') },
    { value: 'normal', label: t('Standard', 'Стандарт') },
    { value: 'round', label: t('Pills', 'Капсулы') },
  ];

  return (
    <div className={styles.stack}>
      <SettingGroup
        title={t('Style Presets (9 visual themes)', 'Пресеты стиля (9 тем оформления)')}
      >
        <SettingRow
          label={t('Choose an interface style', 'Выберите стиль интерфейса')}
          description={t(
            'Instantly updates Settings and every floating toolbar across all websites',
            'Мгновенно меняет оформление страницы настроек и всех всплывающих панелей на любых сайтах',
          )}
          stacked
        >
          <div
            className={styles.presetGrid}
            role="group"
            aria-label={t('Style presets', 'Пресеты оформления')}
          >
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
                  <div className={styles.presetTag}>{preset.tagline[locale]}</div>
                </div>
              </button>
            ))}
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('Colors & Light / Dark', 'Цвета и свет/тьма')}>
        <SettingRow
          label={t('Theme Mode', 'Режим темы')}
          description={t(
            'Matches your OS theme automatically or locks to Light / Dark',
            'Автоматически подстраивается под систему или фиксируется на светлой/тёмной',
          )}
          control={
            <SegmentedControl
              value={appearance.theme}
              options={themeOptions}
              ariaLabel={t('Color theme mode', 'Выбор цветовой темы')}
              onChange={(theme) => patch({ appearance: { theme } })}
            />
          }
        />
        <SettingRow
          label={t('Accent Color', 'Акцентный цвет')}
          description={t(
            'Keep the preset’s signature accent or pick your own',
            'Можно оставить фирменный цвет пресета или выбрать свой',
          )}
          control={
            <div
              className={styles.swatchRow}
              role="group"
              aria-label={t('Accent color', 'Акцентный цвет')}
            >
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={styles.swatch}
                  aria-label={c.label[locale]}
                  title={c.label[locale]}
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

      <SettingGroup
        title={t('Materials & Motion Tuning', 'Тонкая настройка материалов и анимаций')}
      >
        <SettingRow
          label={t('Glass Blur Intensity', 'Интенсивность размытия (Blur)')}
          description={t(
            'Controls the frosted-glass backdrop blur on toolbars and dialogs',
            'Сила эффекта матового стекла на панелях и окнах',
          )}
          icon={<Droplets size={17} strokeWidth={1.75} />}
          control={
            <Slider
              value={appearance.blurStrength}
              min={0}
              max={40}
              step={2}
              suffix=" px"
              ariaLabel={t('Backdrop blur strength', 'Сила размытия фона')}
              onChange={(blurStrength) => patch({ appearance: { blurStrength } })}
            />
          }
        />
        <SettingRow
          label={t('Corner Roundness', 'Скругление углов')}
          description={t(
            'Adjusts corner radius across cards, buttons, and floating panels',
            'Определяет форму карточек, кнопок и всплывающих панелей',
          )}
          icon={<SquareRoundCorner size={17} strokeWidth={1.75} />}
          control={
            <SegmentedControl
              value={appearance.radiusScale}
              options={radiusOptions}
              ariaLabel={t('Corner roundness', 'Скругление углов')}
              onChange={(radiusScale) => patch({ appearance: { radiusScale } })}
            />
          }
        />
        <SettingRow
          label={t('Text Scale', 'Масштаб текста')}
          description={t(
            'Font size in Settings and floating Popover answers',
            'Размер шрифта в настройках и всплывающих ответах',
          )}
          icon={<Type size={17} strokeWidth={1.75} />}
          control={
            <Slider
              value={appearance.fontScale}
              min={90}
              max={115}
              step={5}
              suffix="%"
              ariaLabel={t('Font scale', 'Масштаб шрифта')}
              onChange={(fontScale) => patch({ appearance: { fontScale } })}
            />
          }
        />
        <SettingRow
          label={t('Spring Animations', 'Spring-анимации')}
          description={t(
            'Smooth scale, blur, and opacity spring transitions on floating panels',
            'Плавное масштабирование, blur и переходы всех всплывающих панелей',
          )}
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={appearance.animations}
              onChange={(animations) => patch({ appearance: { animations } })}
              ariaLabel={t('Enable spring animations', 'Включить spring-анимации')}
            />
          }
        />
        <SettingRow
          label={t('Toast Notifications', 'Всплывающие уведомления (Тосты)')}
          description={t(
            'Show brief confirmations like “Copied” and “Downloading image”',
            'Показывать подтверждения вроде «Скопировано» и «Изображение загружается»',
          )}
          icon={<Bell size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={appearance.showToasts}
              onChange={(showToasts) => patch({ appearance: { showToasts } })}
              ariaLabel={t('Show toast notifications', 'Показывать тост-уведомления')}
            />
          }
        />
      </SettingGroup>
    </div>
  );
}
