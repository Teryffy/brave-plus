import { t } from '@/utils/i18n';

/**
 * Typed message protocol between content scripts, extension pages,
 * the background service worker and the offscreen document.
 */
export interface TranslationResult {
  text: string;
  sourceLang: string;
  targetLang: string;
  provider: string;
}

export interface SpellMatch {
  offset: number;
  length: number;
  word: string;
  suggestions: string[];
}

export interface SpellCheckResult {
  language: string;
  matches: SpellMatch[];
}

export interface InlineAiResult {
  answer: string;
  engine: string;
  model?: string;
}

export interface SmartSearchSuggestionPayload {
  sites: {
    url: string;
    host: string;
    title: string;
    viaLayout: boolean;
  }[];
  switchedQuery: string | null;
  redirectUrl: string | null;
  translation: TranslationResult | null;
}

export interface OcrProgress {
  jobId: string;
  status: string;
  /** 0–1 */
  progress: number;
}

/** Requests handled by the background service worker. */
export interface BackgroundMessages {
  'image:download': { req: { url: string; filename?: string }; res: number };
  'image:fetch': { req: { url: string }; res: string };
  'image:lens': { req: { url?: string; dataUrl?: string } };
  'image:ocr': { req: { jobId: string; url?: string; dataUrl?: string }; res: string };
  'image:ocr-ai': {
    req: { url?: string; dataUrl?: string; prompt?: string };
    res: InlineAiResult;
  };
  'image:qr': { req: { url?: string; dataUrl?: string }; res: string | null };
  'screen:capture-visible': { req: Record<string, never>; res: string };
  'text:search': { req: { query: string } };
  'text:translate': { req: { text: string; target: string }; res: TranslationResult };
  'ai:ask': { req: { text: string; customPrompt?: string } };
  'ai:inline': { req: { text: string; instruction?: string }; res: InlineAiResult };
  'spell:check': { req: { text: string; language: string }; res: SpellCheckResult };
  'search:suggest': {
    req: { query: string; includeTranslation?: boolean };
    res: SmartSearchSuggestionPayload;
  };
  'search:top-sites': {
    req: { limit?: number };
    res: { host: string; title: string; score: number }[];
  };
  'search:refresh-index': { req: Record<string, never>; res: number };
  'clipboard:write-text': { req: { text: string } };
  'lens:take-image': { req: { id: string }; res: string };
  'options:open': { req: { section?: string } };
}

/** Requests handled by the offscreen document. */
export interface OffscreenMessages {
  'offscreen:ping': { req: Record<string, never>; res: true };
  'offscreen:ocr': { req: { jobId: string; dataUrl: string; languages: string[] }; res: string };
  'offscreen:qr': { req: { dataUrl: string }; res: string | null };
  'offscreen:clipboard': { req: { text: string } };
}

/** Fire-and-forget events pushed to content scripts / pages. */
export interface EventMessages {
  'ocr:progress': OcrProgress;
  'snip:start': { screenshotDataUrl: string };
}

type Payload<M, K extends keyof M> = M[K] extends { req: infer R } ? R : never;
type Result<M, K extends keyof M> = M[K] extends { res: infer R } ? R : undefined;

export type BackgroundType = keyof BackgroundMessages;
export type BackgroundRequest<K extends BackgroundType = BackgroundType> = {
  [T in K]: { type: T; payload: Payload<BackgroundMessages, T> };
}[K];
export type BackgroundResult<K extends BackgroundType> = Result<BackgroundMessages, K>;

export type OffscreenType = keyof OffscreenMessages;
export type OffscreenRequest<K extends OffscreenType = OffscreenType> = {
  [T in K]: { target: 'offscreen'; type: T; payload: Payload<OffscreenMessages, T> };
}[K];
export type OffscreenResult<K extends OffscreenType> = Result<OffscreenMessages, K>;

export type EventType = keyof EventMessages;
export type EventMessage<K extends EventType = EventType> = {
  [T in K]: { event: T; payload: EventMessages[T] };
}[K];

export type Envelope<T> = { ok: true; data: T } | { ok: false; error: string };

export class MessageError extends Error {
  override name = 'MessageError';
}

function unwrap<T>(response: Envelope<T> | undefined): T {
  if (!response)
    throw new MessageError(
      t(
        'No response from the extension. Try reloading the page.',
        'Нет ответа от расширения. Обновите страницу.',
      ),
    );
  if (!response.ok) throw new MessageError(response.error);
  return response.data;
}

export async function sendToBackground<K extends BackgroundType>(
  type: K,
  payload: Payload<BackgroundMessages, K>,
): Promise<BackgroundResult<K>> {
  try {
    const response = await chrome.runtime.sendMessage<
      { type: K; payload: Payload<BackgroundMessages, K> },
      Envelope<BackgroundResult<K>> | undefined
    >({ type, payload });
    return unwrap(response);
  } catch (error) {
    if (error instanceof MessageError) throw error;
    // "Extension context invalidated" after an update/reload of the extension.
    throw new MessageError(
      t(
        'The extension was updated. Please reload the page.',
        'Расширение было обновлено. Перезагрузите страницу.',
      ),
    );
  }
}

export async function sendToOffscreen<K extends OffscreenType>(
  type: K,
  payload: Payload<OffscreenMessages, K>,
): Promise<OffscreenResult<K>> {
  const response = await chrome.runtime.sendMessage<
    { target: 'offscreen'; type: K; payload: Payload<OffscreenMessages, K> },
    Envelope<OffscreenResult<K>> | undefined
  >({ target: 'offscreen', type, payload });
  return unwrap(response);
}

export function isEventMessage(message: unknown): message is EventMessage {
  return typeof message === 'object' && message !== null && 'event' in message;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return typeof error === 'string' ? error : t('Unknown error', 'Неизвестная ошибка');
}
