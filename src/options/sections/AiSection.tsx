import { useState } from 'react';
import { Bot, Eye, EyeOff, KeyRound, MessageSquareText, Sparkles } from 'lucide-react';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { RadioList, type RadioOption } from '@/components/RadioList';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { SettingGroup, SettingRow } from '@/components/SettingGroup';
import { AI_PROVIDERS, type AiProviderId } from '@/services/ai/providers';
import type {
  AiActionMode,
  AiResponseStyle,
  InlineAiEngine,
  Settings,
  SettingsPatch,
} from '@/storage/schema';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

const MODE_OPTIONS: readonly SegmentOption<AiActionMode>[] = [
  { value: 'inline', label: 'Ответ в Popover' },
  { value: 'tab', label: 'Открывать сайт' },
];

const ENGINE_OPTIONS: readonly RadioOption<InlineAiEngine>[] = [
  {
    value: 'free',
    title: 'Бесплатный встроенный ИИ (без ключа)',
    subtitle: 'Использует Chrome Built-in AI (если доступен) или бесплатный облачный ИИ',
    badge: 'По умолчанию',
  },
  {
    value: 'gemini-api',
    title: 'Google Gemini API (свой ключ)',
    subtitle: 'Очень быстрые ответы на бесплатном тарифе Google AI Studio без жёстких задержек',
    badge: 'Рекомендуется',
  },
  {
    value: 'openai-compatible',
    title: 'OpenAI / Groq / OpenRouter / DeepSeek / Ollama',
    subtitle: 'Любой OpenAI-совместимый API или локальная модель Ollama без интернета',
  },
];

const STYLE_OPTIONS: readonly SegmentOption<AiResponseStyle>[] = [
  { value: 'concise', label: 'Кратко' },
  { value: 'detailed', label: 'Подробно' },
  { value: 'simple', label: 'Просто' },
];

const PROVIDER_OPTIONS: readonly RadioOption<AiProviderId>[] = AI_PROVIDERS.map((p) => ({
  value: p.id,
  title: p.name,
  subtitle: p.host,
  badge: 'buildUrl' in p ? 'URL-параметр' : 'Автовставка',
}));

const API_PRESETS = [
  {
    label: 'Groq (быстрый)',
    base: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
  },
  { label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
  { label: 'DeepSeek API', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: 'Ollama (локально)', base: 'http://localhost:11434/v1', model: 'llama3.2' },
];

const PROMPT_PRESETS = [
  { label: 'Как есть', value: '{text}' },
  { label: 'Объясни просто', value: 'Объясни простыми словами:\n\n{text}' },
  { label: 'Кратко', value: 'Сделай краткую выжимку из этого текста:\n\n{text}' },
];

export function AiSection({ settings, patch }: Props) {
  const [showKey, setShowKey] = useState(false);
  const { ai } = settings;

  return (
    <div className={styles.stack}>
      <SettingGroup title="Как работает «Спросить ИИ»">
        <SettingRow
          label="Режим работы"
          description="В режиме Popover ответ появляется прямо на странице поверх текста — без переходов на сторонние сайты"
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          control={
            <SegmentedControl
              value={ai.mode}
              options={MODE_OPTIONS}
              ariaLabel="Режим работы ИИ"
              onChange={(mode) => patch({ ai: { mode } })}
            />
          }
        />
        <SettingRow
          label="Стиль встроенных ответов"
          description="Определяет длину и подачу ответа внутри Popover"
          icon={<MessageSquareText size={17} strokeWidth={1.75} />}
          disabled={ai.mode !== 'inline'}
          control={
            <SegmentedControl
              value={ai.responseStyle}
              options={STYLE_OPTIONS}
              disabled={ai.mode !== 'inline'}
              ariaLabel="Стиль ответов ИИ"
              onChange={(responseStyle) => patch({ ai: { responseStyle } })}
            />
          }
        />
      </SettingGroup>

      {ai.mode === 'inline' && (
        <>
          <SettingGroup title="Движок для ответов внутри Popover">
            <RadioList
              value={ai.inlineEngine}
              options={ENGINE_OPTIONS}
              ariaLabel="Движок встроенного ИИ"
              onChange={(inlineEngine) => patch({ ai: { inlineEngine } })}
            />
          </SettingGroup>

          {ai.inlineEngine !== 'free' && (
            <SettingGroup title="Параметры API">
              {ai.inlineEngine === 'openai-compatible' && (
                <SettingRow label="Быстрые пресеты API" stacked>
                  <div className={styles.chipGrid}>
                    {API_PRESETS.map((p) => (
                      <Button
                        key={p.label}
                        variant="ghost"
                        onClick={() => patch({ ai: { apiBaseUrl: p.base, apiModel: p.model } })}
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                </SettingRow>
              )}

              <SettingRow
                label="Ключ и модель"
                description="Ключ хранится локально в вашем браузере и отправляется только на выбранный API"
                icon={<KeyRound size={17} strokeWidth={1.75} />}
                stacked
              >
                <div className={styles.inlineForm}>
                  <input
                    type={showKey ? 'text' : 'password'}
                    className={styles.textInput}
                    placeholder={
                      ai.inlineEngine === 'gemini-api'
                        ? 'AIza... (ключ Google AI Studio)'
                        : 'sk-... (для локального Ollama можно оставить пустым)'
                    }
                    value={ai.apiKey}
                    aria-label="API ключ"
                    onChange={(e) => patch({ ai: { apiKey: e.target.value } })}
                  />
                  <Button
                    variant="ghost"
                    aria-label={showKey ? 'Скрыть ключ' : 'Показать ключ'}
                    onClick={() => setShowKey((v) => !v)}
                  >
                    {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </Button>
                </div>

                <div className={styles.fieldGrid}>
                  {ai.inlineEngine === 'openai-compatible' && (
                    <label className={styles.fieldLabel}>
                      Base URL
                      <input
                        type="url"
                        className={styles.textInput}
                        value={ai.apiBaseUrl}
                        onChange={(e) => patch({ ai: { apiBaseUrl: e.target.value } })}
                      />
                    </label>
                  )}
                  <label className={styles.fieldLabel}>
                    Модель
                    <input
                      type="text"
                      className={styles.textInput}
                      placeholder={
                        ai.inlineEngine === 'gemini-api' ? 'gemini-2.5-flash' : 'gpt-4o-mini'
                      }
                      value={ai.apiModel}
                      onChange={(e) => patch({ ai: { apiModel: e.target.value } })}
                    />
                  </label>
                </div>
              </SettingRow>
            </SettingGroup>
          )}

          {ai.inlineEngine === 'free' && (
            <Notice title="О бесплатном режиме" tone="info" icon={<Bot size={16} />}>
              Бесплатный движок работает сразу без ключей (имеет паузу ~45 сек между запросами). Для
              мгновенных ответов без задержек подключите бесплатный ключ{' '}
              <strong>Google Gemini API</strong> или <strong>Groq</strong> выше.
            </Notice>
          )}
        </>
      )}

      <SettingGroup title="Веб-чат для кнопки «Открыть в…» и режима новой вкладки">
        <RadioList
          value={ai.provider}
          options={PROVIDER_OPTIONS}
          ariaLabel="Выбор веб-чата ИИ"
          onChange={(provider) => patch({ ai: { provider } })}
        />
      </SettingGroup>

      <SettingGroup title="Шаблон запроса">
        <SettingRow
          label="Формат промпта"
          description="Метка {text} автоматически заменяется на выделенный фрагмент"
          stacked
        >
          <textarea
            className={styles.textarea}
            value={ai.promptTemplate}
            aria-label="Шаблон запроса для ИИ"
            onChange={(e) => patch({ ai: { promptTemplate: e.target.value } })}
          />
          <div className={styles.chipGrid}>
            {PROMPT_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="ghost"
                onClick={() => patch({ ai: { promptTemplate: preset.value } })}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </SettingRow>
      </SettingGroup>
    </div>
  );
}
