import { errorMessage, sendToBackground } from '@/shared/messages';
import { getSettings } from '@/storage/settings';
import { dataUrlToBlob } from '@/utils/dataUrl';
import { extensionForMime, mimeFromDataUrl } from '@/utils/filename';
import { createTranslator, setUiLocale } from '@/utils/i18n';
import { browserLanguage } from '@/utils/language';

const titleEl = document.getElementById('lens-title') as HTMLHeadingElement;
const statusEl = document.getElementById('lens-status') as HTMLParagraphElement;
const previewWrap = document.getElementById('lens-preview-wrap') as HTMLDivElement;
const previewImg = document.getElementById('lens-preview') as HTMLImageElement;
const progressEl = document.getElementById('lens-progress') as HTMLDivElement;
const actionsEl = document.getElementById('lens-actions') as HTMLDivElement;
const retryBtn = document.getElementById('lens-retry') as HTMLButtonElement;
const downloadBtn = document.getElementById('lens-download') as HTMLButtonElement;
const form = document.getElementById('lens-form') as HTMLFormElement;
const fileInput = document.getElementById('lens-file') as HTMLInputElement;
const hlInput = document.getElementById('lens-hl') as HTMLInputElement;

async function init(): Promise<void> {
  const settings = await getSettings();
  const locale = settings.appearance.locale;
  setUiLocale(locale);
  const t = createTranslator(locale);

  document.documentElement.lang = locale;
  titleEl.textContent = t('Sending to Google Lens…', 'Отправка в Google Lens…');
  statusEl.textContent = t(
    'Preparing your image for visual search.',
    'Подготавливаем изображение для визуального поиска.',
  );
  previewImg.alt = t('Image to search', 'Изображение для поиска');
  retryBtn.textContent = t('Open Google Lens', 'Открыть Google Lens');
  downloadBtn.textContent = t('Download Image', 'Скачать изображение');

  const showError = (message: string): void => {
    titleEl.textContent = t('Could not upload image', 'Не удалось отправить изображение');
    statusEl.textContent = message;
    progressEl.hidden = true;
    actionsEl.hidden = false;
  };

  if (settings.appearance.theme !== 'system') {
    document.documentElement.dataset.theme = settings.appearance.theme;
  }
  document.documentElement.dataset.preset = settings.appearance.preset;
  document.documentElement.dataset.accent = settings.appearance.accent;
  document.documentElement.dataset.animations = String(settings.appearance.animations);
  hlInput.value = browserLanguage();

  const id = window.location.hash.replace(/^#/, '').trim();
  if (!id) {
    showError(t('Missing image identifier.', 'Отсутствует идентификатор изображения.'));
    return;
  }

  let dataUrl: string;
  try {
    dataUrl = await sendToBackground('lens:take-image', { id });
  } catch (error) {
    showError(errorMessage(error));
    return;
  }

  previewImg.src = dataUrl;
  previewWrap.hidden = false;

  const mime = mimeFromDataUrl(dataUrl) ?? 'image/png';
  const ext = extensionForMime(mime);
  const blob = await dataUrlToBlob(dataUrl);
  const file = new File([blob], `brave-plus-lens.${ext}`, { type: blob.type || mime });

  const transfer = new DataTransfer();
  transfer.items.add(file);
  fileInput.files = transfer.files;

  retryBtn.addEventListener('click', () => {
    form.submit();
  });

  downloadBtn.addEventListener('click', () => {
    void sendToBackground('image:download', { url: dataUrl });
  });

  // Submit multipart upload directly to Google Lens (handles blob/data/private images).
  window.setTimeout(() => {
    try {
      form.submit();
    } catch (error) {
      showError(errorMessage(error));
    }
  }, 120);
}

void init();
