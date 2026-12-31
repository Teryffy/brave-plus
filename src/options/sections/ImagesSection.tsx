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
import { createTranslator } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const OCR_LANGS: readonly { code: string; label: string }[] = [
  { code: 'eng', label: 'English' },
  { code: 'rus', label: 'Русский' },
  { code: 'ukr', label: 'Українська' },
  { code: 'deu', label: 'Deutsch' },
  { code: 'fra', label: 'Français' },
  { code: 'spa', label: 'Español' },
  { code: 'chi_sim', label: '中文' },
  { code: 'jpn', label: '日本語' },
];

export function ImagesSection({ settings, patch }: Props) {
  const t = createTranslator(settings.appearance.locale);
  const img = settings.imageTools;
  const disabled = !img.enabled;
  const iconSize = img.size === 'small' ? 15 : img.size === 'large' ? 19 : 17;

  const sizeOptions: readonly { value: PanelSize; label: string }[] = [
    { value: 'small', label: t('Compact', 'Компактный') },
    { value: 'medium', label: t('Medium', 'Средний') },
    { value: 'large', label: t('Large', 'Крупный') },
  ];

  const downloadFormatOptions: readonly { value: ImageDownloadFormat; label: string }[] = [
    { value: 'original', label: t('Original', 'Оригинал') },
    { value: 'png', label: 'PNG' },
    { value: 'jpeg', label: 'JPG' },
  ];

  const positionOptions: readonly { value: PanelPosition; label: string; cls: string }[] = [
    { value: 'top-left', label: t('Top Left', 'Сверху слева'), cls: styles.posTopLeft ?? '' },
    { value: 'top-right', label: t('Top Right', 'Сверху справа'), cls: styles.posTopRight ?? '' },
    {
      value: 'bottom-left',
      label: t('Bottom Left', 'Снизу слева'),
      cls: styles.posBottomLeft ?? '',
    },
    {
      value: 'bottom-right',
      label: t('Bottom Right', 'Снизу справа'),
      cls: styles.posBottomRight ?? '',
    },
  ];

  const posMeta = positionOptions.find((p) => p.value === img.position) ?? positionOptions[1]!;

  const toggleOcrLang = (code: string) => {
    const current = settings.ocr.languages;
    const exists = current.includes(code);
    if (exists && current.length === 1) return;
    const next = exists ? current.filter((c) => c !== code) : [...current, code];
    patch({ ocr: { languages: next } });
  };

  return (
    <div className={styles.stack}>
      <div
        className={styles.previewStage}
        aria-label={t('Image toolbar preview', 'Предпросмотр панели изображений')}
      >
        <span className={styles.previewLabel}>
          {t(
            `Appears after ${img.hoverDelay} ms (≥ ${img.minSize}×${img.minSize} px)`,
            `Появляется через ${img.hoverDelay} мс (≥ ${img.minSize}×${img.minSize} px)`,
          )}
        </span>
        {img.enabled && (img.search || img.download || img.ocr || img.copy) && (
          <div
            className={`${styles.previewToolbar} ${posMeta.cls}`}
            data-size={img.size}
            style={{ opacity: img.opacity / 100 }}
          >
            {img.search && (
              <span
                className={styles.previewBtn}
                title={t('Search with Google Lens', 'Поиск в Google Lens')}
              >
                <Search size={iconSize} strokeWidth={1.75} />
              </span>
            )}
            {img.download && (
              <span className={styles.previewBtn} title={t('Download', 'Скачать')}>
                <Download size={iconSize} strokeWidth={1.75} />
              </span>
            )}
            {img.ocr && (
              <span className={styles.previewBtn} title="OCR">
                <ScanText size={iconSize} strokeWidth={1.75} />
              </span>
            )}
            {img.copy && (
              <span className={styles.previewBtn} title={t('Copy image', 'Копировать изображение')}>
                <ClipboardCopy size={iconSize} strokeWidth={1.75} />
              </span>
            )}
          </div>
        )}
      </div>

      <SettingGroup title={t('Image Toolbar', 'Панель изображений')}>
        <SettingRow
          label={t('Show toolbar on hover', 'Показывать панель при наведении')}
          description={t(
            'Works on <img>, <picture>, <svg><image>, and CSS background-image',
            'Работает на <img>, <picture>, <svg><image> и CSS background-image',
          )}
          control={
            <Toggle
              checked={img.enabled}
              onChange={(enabled) => patch({ imageTools: { enabled } })}
              ariaLabel={t('Enable image toolbar', 'Включить панель изображений')}
            />
          }
        />
        <SettingRow
          label={t('Search (Google Lens)', 'Поиск (Google Lens)')}
          description={t(
            'Visual image search in a new tab',
            'Визуальный поиск по изображению в новой вкладке',
          )}
          icon={<Search size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.search}
              disabled={disabled}
              onChange={(search) => patch({ imageTools: { search } })}
              ariaLabel={t('Image search button', 'Кнопка поиска по изображению')}
            />
          }
        />
        <SettingRow
          label={t('Download', 'Скачать')}
          description={t(
            'Instant one-click download without opening a new tab',
            'Мгновенная загрузка файла без открытия новой вкладки',
          )}
          icon={<Download size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.download}
              disabled={disabled}
              onChange={(download) => patch({ imageTools: { download } })}
              ariaLabel={t('Download image button', 'Кнопка скачивания изображения')}
            />
          }
        />
        <SettingRow
          label={t('OCR — Recognize Text', 'OCR — распознать текст')}
          description={t(
            'Offline local text recognition powered by Tesseract.js',
            'Локальное распознавание текста с изображения через Tesseract.js',
          )}
          icon={<ScanText size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.ocr}
              disabled={disabled}
              onChange={(ocr) => patch({ imageTools: { ocr } })}
              ariaLabel={t('OCR button', 'Кнопка OCR')}
            />
          }
        />
        <SettingRow
          label={t('Copy Image', 'Копировать изображение')}
          description={t(
            'Copies the image directly to your clipboard as PNG',
            'Копирует картинку напрямую в буфер обмена в формате PNG',
          )}
          icon={<ClipboardCopy size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.copy}
              disabled={disabled}
              onChange={(copy) => patch({ imageTools: { copy } })}
              ariaLabel={t('Copy image button', 'Кнопка копирования изображения')}
            />
          }
        />
        <SettingRow
          label={t(
            'Download Format (WebP / AVIF Conversion)',
            'Формат скачивания (конвертация WebP / AVIF)',
          )}
          description={t(
            'Automatically converts WebP and AVIF images to PNG or JPG when saving',
            'Автоматически конвертирует WebP и AVIF в PNG или JPG при сохранении',
          )}
          icon={<FileImage size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <SegmentedControl
              value={img.downloadFormat}
              options={downloadFormatOptions}
              disabled={disabled}
              ariaLabel={t('Image download format', 'Формат скачивания изображений')}
              onChange={(downloadFormat) => patch({ imageTools: { downloadFormat } })}
            />
          }
        />
        <SettingRow
          label={t('Shift Hover Zoom', 'Hover Zoom по клавише Shift')}
          description={t(
            'Hold Shift while hovering a thumbnail to preview the full-size image',
            'Зажмите Shift при наведении на миниатюру, чтобы увидеть оригинал во весь экран',
          )}
          icon={<ZoomIn size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={img.hoverZoom}
              onChange={(hoverZoom) => patch({ imageTools: { hoverZoom } })}
              ariaLabel={t('Enable Shift hover zoom', 'Включить Hover Zoom по клавише Shift')}
            />
          }
        />
        <SettingRow
          label={t('Hover QR Code Scanner', 'Сканер QR-кодов при наведении')}
          description={t(
            'Hover an image containing a QR code for 1 second to reveal a "Scan QR" button (stays hidden on regular photos)',
            'Если задержать курсор на картинке с QR-кодом на 1 секунду, в панели появится кнопка «Сканировать QR» (на обычных фото скрыта)',
          )}
          icon={<QrCode size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Toggle
              checked={img.qrScanner}
              disabled={disabled}
              onChange={(qrScanner) => patch({ imageTools: { qrScanner } })}
              ariaLabel={t('Enable hover QR scanner', 'Включить сканер QR-кодов при наведении')}
            />
          }
        />
      </SettingGroup>

      <SettingGroup title={t('Timing & Filters', 'Скорость срабатывания и фильтры')}>
        <SettingRow
          label={t('Hover Show Delay', 'Задержка появления при наведении')}
          description={t(
            'Higher values prevent accidental popups while scrolling feeds',
            'Чем выше значение, тем меньше случайных срабатываний при прокрутке ленты',
          )}
          icon={<Clock size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={img.hoverDelay}
              min={0}
              max={1000}
              step={20}
              suffix={t(' ms', ' мс')}
              disabled={disabled}
              ariaLabel={t('Image toolbar show delay', 'Задержка появления панели изображений')}
              onChange={(hoverDelay) => patch({ imageTools: { hoverDelay } })}
            />
          }
        />
        <SettingRow
          label={t('Hide Delay', 'Задержка скрытия')}
          description={t(
            'How long the toolbar stays visible after your pointer leaves',
            'Сколько панель остаётся видимой после увода курсора',
          )}
          icon={<TimerOff size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Slider
              value={img.hideDelay}
              min={0}
              max={1500}
              step={20}
              suffix={t(' ms', ' мс')}
              disabled={disabled}
              ariaLabel={t('Image toolbar hide delay', 'Задержка скрытия панели изображений')}
              onChange={(hideDelay) => patch({ imageTools: { hideDelay } })}
            />
          }
        />
        <SettingRow
          label={t('Minimum Image Size', 'Минимальный размер картинки')}
          description={t(
            'Icons and thumbnails smaller than this threshold are ignored',
            'Иконки и превью меньше этого порога игнорируются',
          )}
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
              ariaLabel={t('Minimum image size', 'Минимальный размер изображения')}
              onChange={(minSize) => patch({ imageTools: { minSize } })}
            />
          }
        />
      </SettingGroup>

      <SettingGroup title={t('Toolbar Appearance', 'Внешний вид панели')}>
        <SettingRow
          label={t('Animations', 'Анимации')}
          description={t(
            'Smooth spring opacity, scale, and blur transitions',
            'Плавные spring-переходы opacity, scale и blur',
          )}
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.appearance.animations}
              onChange={(animations) => patch({ appearance: { animations } })}
              ariaLabel={t('Enable animations', 'Включить анимации')}
            />
          }
        />
        <SettingRow
          label={t('Toolbar Size', 'Размер панели')}
          disabled={disabled}
          control={
            <SegmentedControl
              value={img.size}
              options={sizeOptions}
              disabled={disabled}
              ariaLabel={t('Image toolbar size', 'Размер панели изображений')}
              onChange={(size) => patch({ imageTools: { size } })}
            />
          }
        />
        <SettingRow
          label={t('Toolbar Opacity', 'Прозрачность панели')}
          description={t(
            'Controls the opacity of the glass toolbar surface',
            'Регулирует непрозрачность стеклянной поверхности',
          )}
          disabled={disabled}
          control={
            <Slider
              value={img.opacity}
              min={40}
              max={100}
              step={5}
              disabled={disabled}
              ariaLabel={t('Image toolbar opacity', 'Прозрачность панели изображений')}
              onChange={(opacity) => patch({ imageTools: { opacity } })}
            />
          }
        />
        <SettingRow label={t('Toolbar Position', 'Положение панели')} stacked disabled={disabled}>
          <div
            className={styles.cornerGrid}
            role="group"
            aria-label={t('Toolbar position on image', 'Положение панели на изображении')}
          >
            {positionOptions.map((pos) => (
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

      <SettingGroup title={t('OCR Recognition Languages', 'Языки распознавания OCR')}>
        <SettingRow
          label={t('Active Tesseract Dictionaries', 'Активные словари Tesseract')}
          description={t(
            'Pick the languages most common on your images (fewer languages = faster OCR; English & Russian work offline)',
            'Выберите языки, которые чаще встречаются на изображениях (меньше языков — быстрее OCR; English и Русский работают офлайн)',
          )}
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

      <Notice
        title={t(
          'AI Vision OCR & Region Snip (Alt + Shift + S)',
          'AI Vision OCR и Ножницы экрана (Alt + Shift + S)',
        )}
        tone="info"
      >
        {settings.appearance.locale === 'ru' ? (
          <>
            В окне OCR доступна кнопка <strong>«Точнее (ИИ)»</strong> для сложных фото, мемов и
            рукописного текста (использует движок из раздела «ИИ»). Сочетание{' '}
            <span className={styles.kbd}>Alt + Shift + S</span> запускает ножницы области — можно
            выделить любой фрагмент экрана (включая видео на паузе и PDF) для OCR, копирования или
            вопроса к ИИ.
          </>
        ) : (
          <>
            The OCR modal includes a <strong>&ldquo;Sharper (AI)&rdquo;</strong> button for stylized
            memes, thumbnails, and handwriting (powered by your engine from the AI tab). Press{' '}
            <span className={styles.kbd}>Alt + Shift + S</span> anywhere to snip a screen region
            (including paused videos and PDFs) for OCR, copying, Lens search, or asking AI.
          </>
        )}
      </Notice>
    </div>
  );
}
