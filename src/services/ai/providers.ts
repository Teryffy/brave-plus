/**
 * AI provider registry. Adding a new assistant = adding one entry to `AI_PROVIDERS`.
 *
 * - `buildUrl`  — services that accept the prompt as a URL parameter.
 * - `inject`    — services without URL prefill: the prompt is typed into the chat
 *                 editor by a one-off script after the page loads.
 */
export interface AiInjectConfig {
  url: string;
  /** CSS selectors of the prompt editor, tried in order. */
  editor: string[];
  /** CSS selectors of the send button, tried in order. */
  submit: string[];
}

export interface AiProvider {
  id: string;
  name: string;
  /** Hostname, used for the favicon in the settings UI. */
  host: string;
  buildUrl?: (prompt: string) => string;
  inject?: AiInjectConfig;
}

const q = encodeURIComponent;

export const AI_PROVIDERS = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    host: 'chatgpt.com',
    buildUrl: (p) => `https://chatgpt.com/?q=${q(p)}`,
  },
  {
    id: 'claude',
    name: 'Claude',
    host: 'claude.ai',
    buildUrl: (p) => `https://claude.ai/new?q=${q(p)}`,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    host: 'gemini.google.com',
    inject: {
      url: 'https://gemini.google.com/app',
      editor: [
        'rich-textarea .ql-editor',
        'div.ql-editor[contenteditable="true"]',
        '[contenteditable="true"][role="textbox"]',
      ],
      submit: [
        'button.send-button',
        'button[aria-label*="Send" i]',
        'button[aria-label*="Отправ" i]',
      ],
    },
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    host: 'chat.deepseek.com',
    inject: {
      url: 'https://chat.deepseek.com/',
      editor: ['textarea#chat-input', 'textarea'],
      submit: ['div[role="button"][aria-disabled="false"]:has(svg)', 'button[type="submit"]'],
    },
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    host: 'www.perplexity.ai',
    buildUrl: (p) => `https://www.perplexity.ai/search?q=${q(p)}`,
  },
  { id: 'grok', name: 'Grok', host: 'grok.com', buildUrl: (p) => `https://grok.com/?q=${q(p)}` },
  {
    id: 'mistral',
    name: 'Le Chat',
    host: 'chat.mistral.ai',
    buildUrl: (p) => `https://chat.mistral.ai/chat?q=${q(p)}`,
  },
] as const satisfies readonly AiProvider[];

export type AiProviderId = (typeof AI_PROVIDERS)[number]['id'];

export function getAiProvider(id: string): AiProvider {
  return AI_PROVIDERS.find((p) => p.id === id) ?? AI_PROVIDERS[0];
}

export function buildPrompt(template: string, text: string): string {
  return template.includes('{text}')
    ? template.replaceAll('{text}', text)
    : `${template}\n\n${text}`.trim();
}
