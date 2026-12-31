import type { AiProviderId } from '@/services/ai/providers';
import type { AccentColorId, StylePresetId } from './presets';

export type PanelPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type PanelSize = 'small' | 'medium' | 'large';
export type ImageDownloadFormat = 'original' | 'png' | 'jpeg';
export type ThemePreference = 'system' | 'light' | 'dark';
export type RadiusScale = 'compact' | 'normal' | 'round';
export type TabReturnMode = 'source' | 'last-active' | 'default';
export type AiActionMode = 'inline' | 'tab';
export type InlineAiEngine = 'free' | 'gemini-api' | 'openai-compatible';
export type AiResponseStyle = 'concise' | 'detailed' | 'simple';

export interface ImageToolsSettings {
  enabled: boolean;
  search: boolean;
  download: boolean;
  ocr: boolean;
  copy: boolean;
  size: PanelSize;
  /** Panel opacity in percent, 40–100. */
  opacity: number;
  position: PanelPosition;
  /** Delay before showing the panel on hover, in ms (0–1000). */
  hoverDelay: number;
  /** Delay before hiding the panel after pointer leaves, in ms (0–1500). */
  hideDelay: number;
  /** Minimum image width & height in CSS px (60–300). */
  minSize: number;
  /** Convert downloaded images (e.g. WebP/AVIF) to PNG or JPEG, or keep original. */
  downloadFormat: ImageDownloadFormat;
  /** Hold Shift while hovering an image to preview it full-size. */
  hoverZoom: boolean;
  /** Detect QR codes after hovering an image for ~1 second and show a Scan QR button. */
  qrScanner: boolean;
}

export interface TextToolsSettings {
  enabled: boolean;
  copy: boolean;
  google: boolean;
  translate: boolean;
  ai: boolean;
  /** BCP-47 language code or `auto` (browser UI language). */
  translateTarget: string;
  /** Delay after selecting text before showing the toolbar, in ms (0–500). */
  showDelay: number;
  /** Delay before hiding the toolbar after clearing selection, in ms (0–1500). */
  hideDelay: number;
  /** Minimum number of characters required to trigger Text Tools (1–20). */
  minLength: number;
  /** Also show Text Tools when selecting text inside inputs and textareas. */
  showInInputs: boolean;
}

export interface VideoSettings {
  autoPip: boolean;
  /** Floating video enhancer pill on hover (clean frame capture, speed 0.25x–4x, volume boost). */
  enhancer: boolean;
  /** Remember and auto-apply playback speed per website hostname. */
  rememberSpeedBySite: boolean;
}

export interface AiSettings {
  /** `inline` answers directly inside the Popover; `tab` opens the AI website. */
  mode: AiActionMode;
  /** Engine used when answering inline inside the Popover. */
  inlineEngine: InlineAiEngine;
  /** Website assistant used for `tab` mode and the "Open in chat" button. */
  provider: AiProviderId;
  /** `{text}` is replaced with the selected text. */
  promptTemplate: string;
  /** Tone/length instruction for inline AI answers. */
  responseStyle: AiResponseStyle;
  /** Optional API key for Gemini API or OpenAI-compatible endpoints (Groq, OpenRouter, DeepSeek, OpenAI). */
  apiKey: string;
  /** Base URL for OpenAI-compatible APIs or local Ollama. */
  apiBaseUrl: string;
  /** Model identifier for custom API engines. */
  apiModel: string;
}

export interface OcrSettings {
  /** Tesseract language codes, e.g. `['eng', 'rus']`. */
  languages: string[];
}

export interface SpellSettings {
  enabled: boolean;
  /** LanguageTool language code or `auto`. */
  language: string;
  /** LanguageTool server; can point to a self-hosted instance. */
  serverUrl: string;
}

export interface TabSettings {
  smartReturn: boolean;
  mode: TabReturnMode;
}

export interface SearchSettings {
  /** Fix wrong keyboard layout (пщщпду → google) in search & omnibox. */
  layoutFix: boolean;
  /** Rank suggestions by the user's own browsing history. */
  useHistory: boolean;
  /** Automatically redirect single mistyped domains/sites entered in the address bar. */
  addressBarRedirect: boolean;
  /** Show a floating Smart Search bar on Google/Brave/Yandex/Bing/DDG with translation & personal sites. */
  searchPageHelper: boolean;
}

export interface AppearanceSettings {
  preset: StylePresetId;
  theme: ThemePreference;
  accent: AccentColorId;
  animations: boolean;
  /** Backdrop blur intensity in px (0–40). */
  blurStrength: number;
  radiusScale: RadiusScale;
  /** Font scale in percent (90–115). */
  fontScale: number;
  showToasts: boolean;
}

export interface Settings {
  schemaVersion: 2;
  imageTools: ImageToolsSettings;
  textTools: TextToolsSettings;
  video: VideoSettings;
  ai: AiSettings;
  ocr: OcrSettings;
  spell: SpellSettings;
  tabs: TabSettings;
  search: SearchSettings;
  appearance: AppearanceSettings;
}

export type SettingsSection = Exclude<keyof Settings, 'schemaVersion'>;

export type SettingsPatch = {
  [K in SettingsSection]?: Partial<Settings[K]>;
};

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 2,
  imageTools: {
    enabled: true,
    search: true,
    download: true,
    ocr: true,
    copy: true,
    size: 'medium',
    opacity: 100,
    position: 'top-right',
    hoverDelay: 320,
    hideDelay: 220,
    minSize: 100,
    downloadFormat: 'original',
    hoverZoom: true,
    qrScanner: true,
  },
  textTools: {
    enabled: true,
    copy: true,
    google: true,
    translate: true,
    ai: true,
    translateTarget: 'auto',
    showDelay: 120,
    hideDelay: 180,
    minLength: 1,
    showInInputs: true,
  },
  video: { autoPip: true, enhancer: true, rememberSpeedBySite: true },
  ai: {
    mode: 'inline',
    inlineEngine: 'free',
    provider: 'chatgpt',
    promptTemplate: '{text}',
    responseStyle: 'concise',
    apiKey: '',
    apiBaseUrl: 'https://api.openai.com/v1',
    apiModel: 'gpt-4o-mini',
  },
  ocr: { languages: ['eng', 'rus'] },
  spell: { enabled: true, language: 'auto', serverUrl: 'https://api.languagetool.org' },
  tabs: { smartReturn: true, mode: 'last-active' },
  search: {
    layoutFix: true,
    useHistory: true,
    addressBarRedirect: true,
    searchPageHelper: true,
  },
  appearance: {
    preset: 'liquid-glass',
    theme: 'system',
    accent: 'preset',
    animations: true,
    blurStrength: 26,
    radiusScale: 'normal',
    fontScale: 100,
    showToasts: true,
  },
};
