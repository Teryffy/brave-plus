import type { InlineAiResult } from '@/shared/messages';
import type { AiResponseStyle, AiSettings } from '@/storage/schema';
import { buildPrompt } from './providers';

const TIMEOUT_MS = 28_000;
const MAX_INPUT = 6000;

interface ChromeLanguageModelSession {
  prompt: (input: string) => Promise<string>;
  destroy?: () => void;
}

interface ChromeLanguageModelApi {
  availability?: () => Promise<string>;
  create?: (options?: {
    initialPrompts?: { role: string; content: string }[];
  }) => Promise<ChromeLanguageModelSession>;
}

function styleInstruction(style: AiResponseStyle, hasCyrillic: boolean): string {
  if (hasCyrillic) {
    switch (style) {
      case 'detailed':
        return 'Отвечай на русском языке, подробно и структурированно, без лишней воды.';
      case 'simple':
        return 'Отвечай на русском языке максимально простыми и понятными словами, как для новичка.';
      default:
        return 'Отвечай на русском языке, кратко, точно и по существу (до 1–2 абзацев или короткий список).';
    }
  }
  switch (style) {
    case 'detailed':
      return 'Respond clearly and thoroughly with helpful structure.';
    case 'simple':
      return 'Explain in very simple, everyday terms.';
    default:
      return 'Respond concisely, accurately, and directly to the point.';
  }
}

async function tryChromeBuiltInAi(
  systemPrompt: string,
  userPrompt: string,
): Promise<InlineAiResult | null> {
  const api = (globalThis as { LanguageModel?: ChromeLanguageModelApi }).LanguageModel;
  if (!api?.availability || !api.create) return null;
  try {
    const status = await api.availability();
    if (status !== 'available' && status !== 'readily') return null;
    const session = await api.create({
      initialPrompts: [{ role: 'system', content: systemPrompt }],
    });
    try {
      const answer = (await session.prompt(userPrompt)).trim();
      if (!answer) return null;
      return { answer, engine: 'Chrome Built-in AI', model: 'Gemini Nano' };
    } finally {
      session.destroy?.();
    }
  } catch {
    return null;
  }
}

async function callPollinationsFree(
  systemPrompt: string,
  userPrompt: string,
): Promise<InlineAiResult> {
  const response = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (response.status === 402 || response.status === 429) {
    throw new Error(
      'Достигнут лимит бесплатного ИИ (1 запрос раз в ~45 сек). Подождите немного, укажите свой бесплатный ключ Gemini/Groq в настройках «ИИ» или откройте вопрос в чате ниже.',
    );
  }
  if (!response.ok) {
    throw new Error(`Бесплатный ИИ временно недоступен (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    model?: string;
  };
  const answer = json.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error('ИИ вернул пустой ответ.');
  return { answer, engine: 'Встроенный ИИ', model: json.model };
}

async function callGeminiApi(
  systemPrompt: string,
  userPrompt: string,
  settings: AiSettings,
): Promise<InlineAiResult> {
  const key = settings.apiKey.trim();
  if (!key) {
    throw new Error('Укажите API-ключ Google Gemini в настройках Brave+ → ИИ.');
  }
  const model = settings.apiModel.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Gemini API: HTTP ${response.status}${detail ? ` — ${detail.slice(0, 140)}` : ''}`,
    );
  }

  const json = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const answer = (json.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text ?? '')
    .join('')
    .trim();
  if (!answer) throw new Error('Gemini API вернул пустой ответ.');
  return { answer, engine: 'Gemini API', model };
}

async function callOpenAiCompatible(
  systemPrompt: string,
  userPrompt: string,
  settings: AiSettings,
): Promise<InlineAiResult> {
  const base = (settings.apiBaseUrl.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    throw new Error('Некорректный Base URL API в настройках «ИИ».');
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  const key = settings.apiKey.trim();
  if (!key && !isLocal) {
    throw new Error(
      'Укажите API-ключ в настройках Brave+ → ИИ (для локального Ollama ключ не нужен).',
    );
  }

  const model = settings.apiModel.trim() || (isLocal ? 'llama3.2' : 'gpt-4o-mini');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (key) headers.Authorization = `Bearer ${key}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`AI API: HTTP ${response.status}${detail ? ` — ${detail.slice(0, 140)}` : ''}`);
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    model?: string;
  };
  const answer = json.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error('API вернул пустой ответ.');
  return { answer, engine: parsed.hostname, model: json.model ?? model };
}

/**
 * Generates an inline AI answer directly for the Text Tools Popover.
 */
export async function askInlineAi(
  selectedText: string,
  instruction: string | undefined,
  settings: AiSettings,
): Promise<InlineAiResult> {
  const cleanText = selectedText.trim().slice(0, MAX_INPUT);
  if (!cleanText) throw new Error('Нет выделенного текста.');

  const userPrompt = instruction?.trim()
    ? `${instruction.trim()}\n\nТекст:\n${cleanText}`
    : buildPrompt(settings.promptTemplate, cleanText);

  const hasCyrillic = /[\u0400-\u04FF]/.test(userPrompt);
  const systemPrompt = styleInstruction(settings.responseStyle, hasCyrillic);

  switch (settings.inlineEngine) {
    case 'gemini-api':
      return callGeminiApi(systemPrompt, userPrompt, settings);
    case 'openai-compatible':
      return callOpenAiCompatible(systemPrompt, userPrompt, settings);
    case 'free':
    default: {
      const local = await tryChromeBuiltInAi(systemPrompt, userPrompt);
      if (local) return local;
      return callPollinationsFree(systemPrompt, userPrompt);
    }
  }
}
