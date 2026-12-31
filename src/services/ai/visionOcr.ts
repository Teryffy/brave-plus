import type { InlineAiResult } from '@/shared/messages';
import type { AiSettings } from '@/storage/schema';

const TIMEOUT_MS = 35_000;
const DEFAULT_OCR_PROMPT =
  'Extract ALL visible text from this image accurately, preserving natural line breaks and layout. Output ONLY the extracted text without commentary, markdown fences, or explanations. If no text is present, reply with an empty string.';

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
  if (!match?.[1] || !match[2]) {
    throw new Error('Некорректный формат изображения для ИИ-распознавания.');
  }
  return { mimeType: match[1], base64: match[2] };
}

async function callGeminiVision(
  dataUrl: string,
  prompt: string,
  settings: AiSettings,
): Promise<InlineAiResult> {
  const key = settings.apiKey.trim();
  if (!key) {
    throw new Error('Укажите API-ключ Google Gemini в настройках Brave+ → ИИ.');
  }
  const { mimeType, base64 } = parseDataUrl(dataUrl);
  const model = settings.apiModel.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }],
        },
      ],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Gemini Vision: HTTP ${response.status}${detail ? ` — ${detail.slice(0, 140)}` : ''}`,
    );
  }

  const json = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const answer = (json.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text ?? '')
    .join('')
    .trim();
  return { answer, engine: 'Gemini Vision', model };
}

async function callOpenAiCompatibleVision(
  dataUrl: string,
  prompt: string,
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
    throw new Error('Укажите API-ключ в настройках Brave+ → ИИ.');
  }

  const model = settings.apiModel.trim() || (isLocal ? 'llama3.2-vision' : 'gpt-4o-mini');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (key) headers.Authorization = `Bearer ${key}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Vision API: HTTP ${response.status}${detail ? ` — ${detail.slice(0, 140)}` : ''}`,
    );
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    model?: string;
  };
  const answer = json.choices?.[0]?.message?.content?.trim() ?? '';
  return { answer, engine: `${parsed.hostname} Vision`, model: json.model ?? model };
}

async function callPollinationsFreeVision(
  dataUrl: string,
  prompt: string,
): Promise<InlineAiResult> {
  const response = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (response.status === 402 || response.status === 429) {
    throw new Error(
      'Достигнут лимит бесплатного ИИ-распознавания (~1 запрос в 45 сек). Для мгновенного AI OCR укажите бесплатный ключ Google Gemini в настройках Brave+ → ИИ.',
    );
  }
  if (!response.ok) {
    throw new Error(`Бесплатный AI Vision временно недоступен (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    model?: string;
  };
  const answer = json.choices?.[0]?.message?.content?.trim() ?? '';
  return { answer, engine: 'AI Vision', model: json.model };
}

/**
 * Recognizes text (or answers a visual question) from a Data URL image using the
 * user's configured AI engine (Gemini Vision, OpenAI-compatible Vision, or Free AI).
 */
export async function recognizeImageWithAi(
  dataUrl: string,
  settings: AiSettings,
  customPrompt?: string,
): Promise<InlineAiResult> {
  const prompt = customPrompt?.trim() || DEFAULT_OCR_PROMPT;
  switch (settings.inlineEngine) {
    case 'gemini-api':
      return callGeminiVision(dataUrl, prompt, settings);
    case 'openai-compatible':
      return callOpenAiCompatibleVision(dataUrl, prompt, settings);
    case 'free':
    default:
      return callPollinationsFreeVision(dataUrl, prompt);
  }
}
