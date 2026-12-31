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
import { createTranslator } from '@/utils/i18n';
import styles from './shared.module.css';

interface Props {
  settings: Settings;
  patch: (delta: SettingsPatch) => void;
}

export function AiSection({ settings, patch }: Props) {
  const [showKey, setShowKey] = useState(false);
  const { ai } = settings;
  const t = createTranslator(settings.appearance.locale);

  const modeOptions: readonly SegmentOption<AiActionMode>[] = [
    { value: 'inline', label: t('Inline Popover', 'Ответ в Popover') },
    { value: 'tab', label: t('Open Website', 'Открывать сайт') },
  ];

  const engineOptions: readonly RadioOption<InlineAiEngine>[] = [
    {
      value: 'free',
      title: t('Free Built-in AI (no key required)', 'Бесплатный встроенный ИИ (без ключа)'),
      subtitle: t(
        'Uses Chrome Built-in AI (when available) or a free cloud endpoint',
        'Использует Chrome Built-in AI (если доступен) или бесплатный облачный ИИ',
      ),
      badge: t('Default', 'По умолчанию'),
    },
    {
      value: 'gemini-api',
      title: t('Google Gemini API (your API key)', 'Google Gemini API (свой ключ)'),
      subtitle: t(
        'Fast answers on Google AI Studio free tier without rate-limit pauses',
        'Очень быстрые ответы на бесплатном тарифе Google AI Studio без жёстких задержек',
      ),
      badge: t('Recommended', 'Рекомендуется'),
    },
    {
      value: 'openai-compatible',
      title: 'OpenAI / Groq / OpenRouter / DeepSeek / Ollama',
      subtitle: t(
        'Any OpenAI-compatible API or an offline local Ollama model',
        'Любой OpenAI-совместимый API или локальная модель Ollama без интернета',
      ),
    },
  ];

  const styleOptions: readonly SegmentOption<AiResponseStyle>[] = [
    { value: 'concise', label: t('Concise', 'Кратко') },
    { value: 'detailed', label: t('Detailed', 'Подробно') },
    { value: 'simple', label: t('Simple', 'Просто') },
  ];

  const providerOptions: readonly RadioOption<AiProviderId>[] = AI_PROVIDERS.map((p) => ({
    value: p.id,
    title: p.name,
    subtitle: p.host,
    badge: 'buildUrl' in p ? t('URL query', 'URL-параметр') : t('Auto-fill', 'Автовставка'),
  }));

  const apiPresets = [
    {
      label: t('Groq (fast)', 'Groq (быстрый)'),
      base: 'https://api.groq.com/openai/v1',
      model: 'llama-3.3-70b-versatile',
    },
    { label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
    { label: 'DeepSeek API', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    { label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    {
      label: t('Ollama (local)', 'Ollama (локально)'),
      base: 'http://localhost:11434/v1',
      model: 'llama3.2',
    },
  ];

  const promptPresets = [
    { label: t('As is', 'Как есть'), value: '{text}' },
    {
      label: t('Explain simply', 'Объясни просто'),
      value: t('Explain in simple words:\n\n{text}', 'Объясни простыми словами:\n\n{text}'),
    },
    {
      label: t('Summarize', 'Кратко'),
      value: t(
        'Summarize the key points of this text:\n\n{text}',
        'Сделай краткую выжимку из этого текста:\n\n{text}',
      ),
    },
  ];

  return (
    <div className={styles.stack}>
      <SettingGroup title={t('How “Ask AI” Works', 'Как работает «Спросить ИИ»')}>
        <SettingRow
          label={t('Response Mode', 'Режим работы')}
          description={t(
            'In Popover mode, answers appear right on the page over your selection — no tab switching',
            'В режиме Popover ответ появляется прямо на странице поверх текста — без переходов на сторонние сайты',
          )}
          icon={<Sparkles size={17} strokeWidth={1.75} />}
          control={
            <SegmentedControl
              value={ai.mode}
              options={modeOptions}
              ariaLabel={t('AI action mode', 'Режим работы ИИ')}
              onChange={(mode) => patch({ ai: { mode } })}
            />
          }
        />
        <SettingRow
          label={t('Inline Answer Style', 'Стиль встроенных ответов')}
          description={t(
            'Controls the length and tone of answers inside the Popover',
            'Определяет длину и подачу ответа внутри Popover',
          )}
          icon={<MessageSquareText size={17} strokeWidth={1.75} />}
          disabled={ai.mode !== 'inline'}
          control={
            <SegmentedControl
              value={ai.responseStyle}
              options={styleOptions}
              disabled={ai.mode !== 'inline'}
              ariaLabel={t('AI response style', 'Стиль ответов ИИ')}
              onChange={(responseStyle) => patch({ ai: { responseStyle } })}
            />
          }
        />
      </SettingGroup>

      {ai.mode === 'inline' && (
        <>
          <SettingGroup title={t('Inline Popover Engine', 'Движок для ответов внутри Popover')}>
            <RadioList
              value={ai.inlineEngine}
              options={engineOptions}
              ariaLabel={t('Inline AI engine', 'Движок встроенного ИИ')}
              onChange={(inlineEngine) => patch({ ai: { inlineEngine } })}
            />
          </SettingGroup>

          {ai.inlineEngine !== 'free' && (
            <SettingGroup title={t('API Configuration', 'Параметры API')}>
              {ai.inlineEngine === 'openai-compatible' && (
                <SettingRow label={t('Quick API Presets', 'Быстрые пресеты API')} stacked>
                  <div className={styles.chipGrid}>
                    {apiPresets.map((p) => (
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
                label={t('API Key & Model', 'Ключ и модель')}
                description={t(
                  'Stored locally in your browser and sent only to the selected API endpoint',
                  'Ключ хранится локально в вашем браузере и отправляется только на выбранный API',
                )}
                icon={<KeyRound size={17} strokeWidth={1.75} />}
                stacked
              >
                <div className={styles.inlineForm}>
                  <input
                    type={showKey ? 'text' : 'password'}
                    className={styles.textInput}
                    placeholder={
                      ai.inlineEngine === 'gemini-api'
                        ? t('AIza... (Google AI Studio key)', 'AIza... (ключ Google AI Studio)')
                        : t(
                            'sk-... (leave empty for local Ollama)',
                            'sk-... (для локального Ollama можно оставить пустым)',
                          )
                    }
                    value={ai.apiKey}
                    aria-label={t('API key', 'API ключ')}
                    onChange={(e) => patch({ ai: { apiKey: e.target.value } })}
                  />
                  <Button
                    variant="ghost"
                    aria-label={
                      showKey
                        ? t('Hide API key', 'Скрыть ключ')
                        : t('Show API key', 'Показать ключ')
                    }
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
                    {t('Model', 'Модель')}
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
            <Notice
              title={t('About Free Mode', 'О бесплатном режиме')}
              tone="info"
              icon={<Bot size={16} />}
            >
              {settings.appearance.locale === 'ru' ? (
                <>
                  Бесплатный движок работает сразу без ключей (имеет паузу ~45 сек между запросами).
                  Для мгновенных ответов без задержек подключите бесплатный ключ{' '}
                  <strong>Google Gemini API</strong> или <strong>Groq</strong> выше.
                </>
              ) : (
                <>
                  The free engine works out of the box with no API key (rate-limited to ~1 request
                  every 45s). For instant responses with no cooldown, add a free{' '}
                  <strong>Google Gemini API</strong> or <strong>Groq</strong> key above.
                </>
              )}
            </Notice>
          )}
        </>
      )}

      <SettingGroup
        title={t(
          'Web Chat for “Open in…” & New-Tab Mode',
          'Веб-чат для кнопки «Открыть в…» и режима новой вкладки',
        )}
      >
        <RadioList
          value={ai.provider}
          options={providerOptions}
          ariaLabel={t('AI web chat provider', 'Выбор веб-чата ИИ')}
          onChange={(provider) => patch({ ai: { provider } })}
        />
      </SettingGroup>

      <SettingGroup title={t('Prompt Template', 'Шаблон запроса')}>
        <SettingRow
          label={t('Prompt Format', 'Формат промпта')}
          description={t(
            'The {text} token is automatically replaced with your selected snippet',
            'Метка {text} автоматически заменяется на выделенный фрагмент',
          )}
          stacked
        >
          <textarea
            className={styles.textarea}
            value={ai.promptTemplate}
            aria-label={t('AI prompt template', 'Шаблон запроса для ИИ')}
            onChange={(e) => patch({ ai: { promptTemplate: e.target.value } })}
          />
          <div className={styles.chipGrid}>
            {promptPresets.map((preset) => (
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
