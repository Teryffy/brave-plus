import {
  ClipboardCopy,
  Clock,
  Download,
  FileImage,
  Maximize2,
  QrCode,
  ScanText,
  Search,
  Sparkles,
  TimerOff,
  ZoomIn,
} from 'lucide-react';
import { Notice } from '@/components/Notice';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Slider } from '@/components/Slider';
import { Toggle } from '@/components/Toggle';
import type {
  ImageDownloadFormat,
  PanelPosition,
  PanelSize,
  Settings,
  SettingsPatch,
} from '@/storage/schema';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const SIZE_OPTIONS: readonly { value: PanelSize; label: string }[] = [
  { value: 'small', label: 'Компактный' },
  { value: 'medium', label: 'Средний' },
  { value: 'large', label: 'Крупный' },
];

const DOWNLOAD_FORMAT_OPTIONS: readonly { value: ImageDownloadFormat; label: string }[] = [
  { value: 'original', label: 'Оригинал' },
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPG' },
];

const POSITION_OPTIONS: readonly { value: PanelPosition; label: string; cls: string }[] = [
  { value: 'top-left', label: 'Сверху слева', cls: styles.posTopLeft ?? '' },
  { value: 'top-right', label: 'Сверху справа', cls: styles.posTopRight ?? '' },
  { value: 'bottom-left', label: 'Снизу слева', cls: styles.posBottomLeft ?? '' },
  { value: 'bottom-right', label: 'Снизу справа', cls: styles.posBottomRight ?? '' },
];

const OCR_LANGS: readonly { code: string; label: string }[] = [
  { code: 'rus', label: 'Русский' },
  { code: 'eng', label: 'English' },
  { code: 'ukr', label: 'Українська' },
  { code: 'deu', label: 'Deutsch' },
  { code: 'fra', label: 'Français' },
  { code: 'spa', label: 'Español' },
  { code: 'chi_sim', label: '中文' },
  { code: 'jpn', label: '日本語' },
];

export function ImagesSection({ settings, patch }: Props) {
  const img = settings.imageTools;
  const disabled = !img.enabled;
  const posMeta = POSITION_OPTIONS.find((p) => p.value === img.position) ?? POSITION_OPTIONS[1]!;
  const iconSize = img.size === 'small' ? 15 : img.size === 'large' ? 19 : 17;

  const toggleOcrLang = (code: string) => {
    const current = settings.ocr.languages;
    const exists = current.includes(code);
    if (exists && current.length === 1) return;
    const next = exists ? current.filter((c) => c !== code) : [...current, code];
    patch({ ocr: { languages: next } });
  };

  return (
    <div className={styles.stack}>
      <div className={styles.previewStage} aria-label="Предпросмотр панели изображений">
        <span className={styles.previewLabel}>
          Появляется через {img.hoverDelay} мс (≥ {img.minSize}×{img.minSize} px)
        </span>
        {img.enabled && (img.search || img.download || img.ocr || img.copy) && (
          <div
            className={`${styles.previewToolbar} ${posMeta.cls}`}
            data-size={img.size}
            style={{ opacity: img.opacity / 100 }}
          >
            {img.search && (
              <span className={styles.previewBtn} title="Поиск в Google Lens">
                <Search size={iconSize} strokeWidth={1.75} />
              </span>
            )}
            {img.download && (
              <span className={styles.previewBtn} title="Скачать">
                <Download size={iconSize} strokeWidth={1.75} />
              </span>
            )}
            {img.ocr && (
              <span className={styles.previewBtn} title="OCR">
                <ScanText size={iconSize} strokeWidth={1.75} />
              </span>
            )}
            {img.copy && (
              <span className={styles.previewBtn} title="Копировать изображение">
                <ClipboardCopy size={iconSize} strokeWidth={1.75} />
              </span>
            )}
          </div>
        )}
      </div>

      <SettingGroup title="Панель изображений">
        <SettingRow
          label="Показывать панель при наведении"
          description="Работает на <img>, <picture>, <svg><image> и CSS background-image"
          control={
            <Toggle
              checked={img.enabled}
              onChange={(enabled) => patch({ imageTools: { enabled } })}
              ariaLabel="Включить панель изображений"
            />
          }
        />
        <SettingRow
          label="Поиск (Google Lens)"
          description="Визуальный поиск по изображению в новой вкладке"
          icon={<Search size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.search}
              disabled={disabled}
              onChange={(search) => patch({ imageTools: { search } })}
              ariaLabel="Кнопка поиска по изображению"
            />
          }
        />
        <SettingRow
          label="Скачать"
          description="Мгновенная загрузка файла без открытия новой вкладки"
          icon={<Download size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.download}
              disabled={disabled}
              onChange={(download) => patch({ imageTools: { download } })}
              ariaLabel="Кнопка скачивания изображения"
            />
          }
        />
        <SettingRow
          label="OCR — распознать текст"
          description="Локальное распознавание текста с изображения через Tesseract.js"
          icon={<ScanText size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.ocr}
              disabled={disabled}
              onChange={(ocr) => patch({ imageTools: { ocr } })}
              ariaLabel="Кнопка OCR"
            />
          }
        />
        <SettingRow
          label="Копировать изображение"
          description="Копирует картинку напрямую в буфер обмена в формате PNG"
          icon={<ClipboardCopy size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.copy}
              disabled={disabled}
              onChange={(copy) => patch({ imageTools: { copy } })}
              ariaLabel="Кнопка копирования изображения"
            />
          }
        />
        <SettingRow
          label="Формат скачивания (конвертация WebP / AVIF)"
          description="Автоматически конвертирует WebP и AVIF в PNG или JPG при сохранении"
          icon={<FileImage size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <SegmentedControl
              value={img.downloadFormat}
              options={DOWNLOAD_FORMAT_OPTIONS}
              disabled={disabled}
              ariaLabel="Формат скачивания изображений"
              onChange={(downloadFormat) => patch({ imageTools: { downloadFormat } })}
            />
          }
        />
        <SettingRow
          label="Hover Zoom по клавише Shift"
          description="Зажмите Shift при наведении на миниатюру, чтобы увидеть оригинал во весь экран"
          icon={<ZoomIn size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={img.hoverZoom}
              onChange={(hoverZoom) => patch({ imageTools: { hoverZoom } })}
              ariaLabel="Включить Hover Zoom по клавише Shift"
            />
          }
        />
        <SettingRow
          label="Сканер QR-кодов при наведении"
          description="Если задержать курсор на картинке с QR-кодом на 1 секунду, в панели появится кнопка «Сканировать QR» (на обычных фото скрыта)"
          icon={<QrCode size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.qrScanner}
              disabled={disabled}
              onChange={(qrScanner) => patch({ imageTools: { qrScanner } })}
              ariaLabel="Включить сканер QR-кодов при наведении"
            />
          }
        />
      </SettingGroup>

      <SettingGroup title="Скорость срабатывания и фильтры">
        <SettingRow
          label="Задержка появления при наведении"
          description="Чем выше значение, тем меньше случайных срабатываний при прокрутке ленты"
          icon={<Clock size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={img.hoverDelay}
              min={0}
              max={1000}
              step={20}
              suffix=" мс"
              disabled={disabled}
              ariaLabel="Задержка появления панели изображений"
              onChange={(hoverDelay) => patch({ imageTools: { hoverDelay } })}
            />
          }
        />
        <SettingRow
          label="Задержка скрытия"
          description="Сколько панель остаётся видимой после увода курсора"
          icon={<TimerOff size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={img.hideDelay}
              min={0}
              max={1500}
              step={20}
              suffix=" мс"
              disabled={disabled}
              ariaLabel="Задержка скрытия панели изображений"
              onChange={(hideDelay) => patch({ imageTools: { hideDelay } })}
            />
          }
        />
        <SettingRow
          label="Минимальный размер картинки"
          description="Иконки и превью меньше этого порога игнорируются"
          icon={<Maximize2 size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={img.minSize}
              min={60}
              max={300}
              step={10}
              suffix=" px"
              disabled={disabled}
              ariaLabel="Минимальный размер изображения"
              onChange={(minSize) => patch({ imageTools: { minSize } })}
            />
          }
        />
      </SettingGroup>

      <SettingGroup title="Внешний вид панели">
        <SettingRow
          label="Анимации"
          description="Плавные spring-переходы opacity, scale и blur"
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.appearance.animations}
              onChange={(animations) => patch({ appearance: { animations } })}
              ariaLabel="Включить анимации"
            />
          }
        />
        <SettingRow
          label="Размер панели"
          disabled={disabled}
          control={
            <SegmentedControl
              value={img.size}
              options={SIZE_OPTIONS}
              disabled={disabled}
              ariaLabel="Размер панели изображений"
              onChange={(size) => patch({ imageTools: { size } })}
            />
          }
        />
        <SettingRow
          label="Прозрачность панели"
          description="Регулирует непрозрачность стеклянной поверхности"
          disabled={disabled}
          control={
            <Slider
              value={img.opacity}
              min={40}
              max={100}
              step={5}
              disabled={disabled}
              ariaLabel="Прозрачность панели изображений"
              onChange={(opacity) => patch({ imageTools: { opacity } })}
            />
          }
        />
        <SettingRow label="Положение панели" stacked disabled={disabled}>
          <div
            className={styles.cornerGrid}
            role="group"
            aria-label="Положение панели на изображении"
          >
            {POSITION_OPTIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                className={styles.cornerBtn}
                disabled={disabled}
                aria-pressed={img.position === pos.value}
                onClick={() => patch({ imageTools: { position: pos.value } })}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Языки распознавания OCR">
        <SettingRow
          label="Активные словари Tesseract"
          description="Выберите языки, которые чаще встречаются на изображениях (меньше языков — быстрее OCR)"
          stacked
        >
          <div className={styles.chipGrid}>
            {OCR_LANGS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={styles.chip}
                aria-pressed={settings.ocr.languages.includes(lang.code)}
                onClick={() => toggleOcrLang(lang.code)}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </SettingRow>
      </SettingGroup>

      <Notice title="AI Vision OCR и Ножницы экрана (Alt + Shift + S)" tone="info">
        В окне OCR доступна кнопка <strong>«Точнее (ИИ)»</strong> для сложных фото, мемов и
        рукописного текста (использует движок из раздела «ИИ»). Сочетание{' '}
        <span className={styles.kbd}>Alt + Shift + S</span> запускает ножницы области — можно
        выделить любой фрагмент экрана (включая видео на паузе и PDF) для OCR, копирования или
        вопроса к ИИ.
      </Notice>
    </div>
  );
}
