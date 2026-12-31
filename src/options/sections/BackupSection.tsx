import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  FileUp,
  KeyRound,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import { errorMessage } from '@/shared/messages';
import { applyBackup, exportBackup, type Settings } from '@/storage/settings';
import { createTranslator, type UiLocale } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  locale: UiLocale;
  onImported: (next: Settings) => void;
  reset: () => Promise<void>;
}

export function BackupSection({ locale, onImported, reset }: Props) {
  const t = createTranslator(locale);
  const [includeDictionary, setIncludeDictionary] = useState(true);
  const [includeApiKey, setIncludeApiKey] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [status, setStatus] = useState<{ tone: 'success' | 'neutral'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownload = async () => {
    const backup = await exportBackup({ includeDictionary, includeApiKey });
    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `brave-plus-settings-${stamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus({
      tone: 'success',
      text: t(
        `Settings saved to brave-plus-settings-${stamp}.json`,
        `Настройки сохранены в файл brave-plus-settings-${stamp}.json`,
      ),
    });
  };

  const handleCopyJson = async () => {
    const backup = await exportBackup({ includeDictionary, includeApiKey });
    await navigator.clipboard.writeText(JSON.stringify(backup, null, 2));
    setStatus({
      tone: 'success',
      text: t('JSON configuration copied to clipboard.', 'JSON-конфиг скопирован в буфер обмена.'),
    });
  };

  const runImport = async (rawText: string) => {
    try {
      const { settings, dictionaryCount } = await applyBackup(rawText);
      onImported(settings);
      const dictNote =
        dictionaryCount !== null
          ? t(` and dictionary (${dictionaryCount} words)`, ` и словарь (${dictionaryCount} слов)`)
          : '';
      setStatus({
        tone: 'success',
        text: t(
          `Settings${dictNote} imported and applied across all open tabs!`,
          `Настройки${dictNote} успешно импортированы и применены ко всем вкладкам!`,
        ),
      });
      setPasteText('');
      setPasteOpen(false);
    } catch (error) {
      setStatus({
        tone: 'neutral',
        text: `${t('Import failed', 'Ошибка импорта')}: ${errorMessage(error)}`,
      });
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setStatus({
        tone: 'neutral',
        text: t('File is too large (max 2 MB).', 'Файл слишком большой (максимум 2 МБ).'),
      });
      return;
    }
    await runImport(await file.text());
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    void handleFile(file);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4500);
      return;
    }
    setConfirmReset(false);
    void (async () => {
      await reset();
      setStatus({
        tone: 'success',
        text: t(
          'All settings restored to factory defaults.',
          'Все настройки восстановлены к значениям по умолчанию.',
        ),
      });
    })();
  };

  return (
    <div className={styles.stack}>
      {status && (
        <Notice
          tone={status.tone === 'success' ? 'success' : 'neutral'}
          icon={status.tone === 'success' ? <CheckCircle2 size={16} /> : undefined}
        >
          {status.text}
        </Notice>
      )}

      <SettingGroup title={t('Export Settings to File', 'Экспорт настроек в файл')}>
        <SettingRow
          label={t('Include Personal Dictionary (T9)', 'Включить пользовательский словарь (T9)')}
          description={t(
            'Bundles your custom ignored words alongside your settings',
            'Сохранит все добавленные вами слова-исключения вместе с настройками',
          )}
          icon={<BookOpen size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={includeDictionary}
              onChange={setIncludeDictionary}
              ariaLabel={t('Include dictionary in export', 'Включить словарь в экспорт')}
            />
          }
        />
        <SettingRow
          label={t('Include AI API Key', 'Включить API-ключ ИИ')}
          description={t(
            'Off by default — leave disabled if you plan to share this file with someone else',
            'Выключено по умолчанию — не включайте, если собираетесь отправить файл другому человеку',
          )}
          icon={<KeyRound size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={includeApiKey}
              onChange={setIncludeApiKey}
              ariaLabel={t('Include API key in export', 'Включить API-ключ в экспорт')}
            />
          }
        />
        <SettingRow
          label={t('Save Configuration', 'Сохранить конфигурацию')}
          description={t(
            'Move your setup to another browser or share your visual preset as a .json file',
            'Файл .json можно перенести на другой компьютер или поделиться своим пресетом',
          )}
          control={
            <>
              <Button variant="ghost" onClick={() => void handleCopyJson()}>
                <Copy size={14} />
                {t('Copy JSON', 'Копировать JSON')}
              </Button>
              <Button variant="primary" onClick={() => void handleDownload()}>
                <Download size={14} />
                {t('Download File', 'Скачать файл')}
              </Button>
            </>
          }
        />
      </SettingGroup>

      <SettingGroup title={t('Import Settings from File', 'Импорт настроек из файла')}>
        <SettingRow
          label={t('Load saved .json backup', 'Загрузить сохранённый .json')}
          description={t(
            'Drag and drop a file here or browse your disk — all settings apply immediately',
            'Перетащите файл сюда или выберите на компьютере — все параметры применятся мгновенно',
          )}
          stacked
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={onFileChange}
          />
          <div
            role="button"
            tabIndex={0}
            className={`${styles.dropZone} ${dragging ? styles.dropZoneActive : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <FileUp size={24} strokeWidth={1.65} />
            <strong>
              {t(
                'Drop brave-plus-settings.json here',
                'Перетащите файл brave-plus-settings.json сюда',
              )}
            </strong>
            <span className={styles.emptyText}>
              {t('or click to choose a file from disk', 'или нажмите, чтобы выбрать файл с диска')}
            </span>
          </div>

          <div className={styles.chipGrid}>
            <Button variant="ghost" onClick={() => setPasteOpen((v) => !v)}>
              <ClipboardPaste size={14} />
              {pasteOpen
                ? t('Hide JSON input', 'Скрыть поле JSON')
                : t('Paste JSON text', 'Вставить JSON из текста')}
            </Button>
          </div>

          {pasteOpen && (
            <>
              <textarea
                className={styles.textarea}
                placeholder='{"app": "Brave+", "settings": { ... }}'
                value={pasteText}
                aria-label={t('Brave+ settings JSON', 'JSON настроек Brave+')}
                onChange={(e) => setPasteText(e.target.value)}
              />
              <div>
                <Button
                  variant="primary"
                  disabled={!pasteText.trim()}
                  onClick={() => void runImport(pasteText)}
                >
                  <Upload size={14} />
                  {t('Apply JSON', 'Применить JSON')}
                </Button>
              </div>
            </>
          )}
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('Reset', 'Сброс')}>
        <SettingRow
          label={t('Reset all settings to defaults', 'Сбросить все настройки по умолчанию')}
          description={t(
            'Restores default values in chrome.storage.sync (your personal dictionary is kept)',
            'Возвращает стандартные значения в chrome.storage.sync (личный словарь остаётся)',
          )}
          icon={<RotateCcw size={17} strokeWidth={1.75} />}
          control={
            <Button variant={confirmReset ? 'danger' : 'default'} onClick={handleReset}>
              {confirmReset ? t('Confirm Reset', 'Подтвердить сброс') : t('Reset', 'Сбросить')}
            </Button>
          }
        />
      </SettingGroup>
    </div>
  );
}
