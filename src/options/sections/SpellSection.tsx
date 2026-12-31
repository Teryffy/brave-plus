import { useState, type SyntheticEvent } from 'react';
import { BookOpen, Globe, Plus, RotateCcw, Server, SpellCheck, Trash2, X } from 'lucide-react';
import { Button } from '@/components/Button';
import { Select } from '@/components/Select';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { Toggle } from '@/components/Toggle';
import { useDictionary } from '@/hooks/useDictionary';
import { DEFAULT_SETTINGS, type Settings, type SettingsPatch } from '@/storage/schema';
import { createTranslator } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

export function SpellSection({ settings, patch }: Props) {
  const t = createTranslator(settings.appearance.locale);
  const { words, add, remove, clear } = useDictionary();
  const [newWord, setNewWord] = useState('');
  const [serverDraft, setServerDraft] = useState(settings.spell.serverUrl);
  const disabled = !settings.spell.enabled;

  const spellLangs = [
    { value: 'auto', label: t('Auto-detect', 'Автоопределение') },
    { value: 'en-US', label: 'English US (en-US)' },
    { value: 'en-GB', label: 'English UK (en-GB)' },
    { value: 'ru-RU', label: 'Русский (ru-RU)' },
    { value: 'uk-UA', label: 'Українська (uk-UA)' },
    { value: 'de-DE', label: 'Deutsch (de-DE)' },
    { value: 'fr', label: 'Français (fr)' },
    { value: 'es', label: 'Español (es)' },
    { value: 'pl-PL', label: 'Polski (pl-PL)' },
  ];

  const onAddWord = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newWord.trim()) return;
    void add(newWord);
    setNewWord('');
  };

  const commitServer = () => {
    const candidate = serverDraft.trim();
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        patch({ spell: { serverUrl: parsed.origin } });
        setServerDraft(parsed.origin);
        return;
      }
    } catch {
      /* revert invalid URL */
    }
    setServerDraft(settings.spell.serverUrl);
  };

  return (
    <div className={styles.stack}>
      <SettingGroup title={t('Smart Spell Check (T9)', 'Умные исправления (T9)')}>
        <SettingRow
          label={t('Right-click typo suggestions', 'Подсказки при ПКМ на слово с ошибкой')}
          description={t(
            'Shows up to 3 replacements via LanguageTool and never auto-corrects without your click',
            'Показывает до 3 вариантов замены через LanguageTool и никогда не исправляет текст без вашего клика',
          )}
          icon={<SpellCheck size={17} strokeWidth={1.75} />}
          control={
            <Toggle
              checked={settings.spell.enabled}
              onChange={(enabled) => patch({ spell: { enabled } })}
              ariaLabel={t('Enable smart spell check', 'Включить умные исправления текста')}
            />
          }
        />
        <SettingRow
          label={t('Check Language', 'Язык проверки')}
          description={t(
            'Detected automatically from the text script and characters by default',
            'По умолчанию определяется автоматически по алфавиту и символам текста',
          )}
          icon={<Globe size={17} strokeWidth={1.75} />}
          disabled={disabled}
          control={
            <Select
              value={settings.spell.language}
              options={spellLangs}
              disabled={disabled}
              ariaLabel={t('Spell check language', 'Язык проверки орфографии')}
              onChange={(language) => patch({ spell: { language } })}
            />
          }
        />
        <SettingRow
          label={t('LanguageTool Server', 'Сервер LanguageTool')}
          description={t(
            'Point to your own self-hosted LanguageTool instance for enhanced privacy',
            'Можно указать собственный self-hosted сервер LanguageTool для повышенной приватности',
          )}
          icon={<Server size={17} strokeWidth={1.75} />}
          stacked
          disabled={disabled}
        >
          <div className={styles.inlineForm}>
            <input
              type="url"
              className={styles.textInput}
              value={serverDraft}
              disabled={disabled}
              aria-label={t('LanguageTool server URL', 'URL сервера LanguageTool')}
              onChange={(e) => setServerDraft(e.target.value)}
              onBlur={commitServer}
            />
            <Button
              variant="ghost"
              disabled={disabled}
              title={t('Reset to public API', 'Сбросить на публичный API')}
              onClick={() => {
                const def = DEFAULT_SETTINGS.spell.serverUrl;
                setServerDraft(def);
                patch({ spell: { serverUrl: def } });
              }}
            >
              <RotateCcw size={15} />
            </Button>
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup
        title={t(
          `Personal Dictionary (${words.length})`,
          `Пользовательский словарь (${words.length})`,
        )}
        aside={
          words.length > 0 ? (
            <Button variant="danger" onClick={() => void clear()}>
              <Trash2 size={14} />
              {t('Clear', 'Очистить')}
            </Button>
          ) : undefined
        }
      >
        <SettingRow
          label={t('Add ignored word', 'Добавить слово в исключения')}
          description={t(
            'Words in your dictionary will never be flagged as typos',
            'Слова из словаря не помечаются как ошибочные',
          )}
          icon={<BookOpen size={17} strokeWidth={1.75} />}
          stacked
        >
          <form className={styles.inlineForm} onSubmit={onAddWord}>
            <input
              type="text"
              className={styles.textInput}
              placeholder={t('e.g. Brave+ or a name…', 'Например, Brave+ или фамилия…')}
              value={newWord}
              aria-label={t('New dictionary word', 'Новое слово для словаря')}
              onChange={(e) => setNewWord(e.target.value)}
            />
            <Button type="submit" variant="primary" disabled={!newWord.trim()}>
              <Plus size={15} />
              {t('Add', 'Добавить')}
            </Button>
          </form>

          {words.length > 0 ? (
            <div className={styles.chipGrid}>
              {words.map((word) => (
                <span key={word} className={styles.wordChip}>
                  <span>{word}</span>
                  <button
                    type="button"
                    className={styles.wordRemove}
                    aria-label={t(`Remove "${word}"`, `Удалить «${word}»`)}
                    onClick={() => void remove(word)}
                  >
                    <X size={12} strokeWidth={2.2} />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className={styles.emptyText}>
              {t(
                'Your dictionary is empty. Add words here or straight from the right-click menu.',
                'Словарь пока пуст. Добавьте слова здесь или прямо из контекстного меню ПКМ.',
              )}
            </p>
          )}
        </SettingRow>
      </SettingGroup>
    </div>
  );
}
