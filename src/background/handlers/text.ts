import { askInlineAi } from '@/services/ai/inlineAi';
import { buildPrompt, getAiProvider } from '@/services/ai/providers';
import { checkSpelling } from '@/services/spell/languageTool';
import { translate } from '@/services/translate/translator';
import { sendToOffscreen } from '@/shared/messages';
import { getSettings } from '@/storage/settings';
import { resolveTargetLanguage } from '@/utils/language';
import { queuePromptInjection } from '../ai/promptInjector';
import { ensureOffscreenDocument } from '../offscreen';
import { openTabNextTo } from '../tabs/openTab';
import type { Handlers } from '../router';

const MAX_QUERY = 1800;

export const googleSearch: Handlers['text:search'] = async ({ query }, sender) => {
  const q = query.trim().slice(0, MAX_QUERY);
  if (!q) return;
  await openTabNextTo(`https://www.google.com/search?q=${encodeURIComponent(q)}`, sender);
};

export const translateText: Handlers['text:translate'] = ({ text, target }) =>
  translate(text, resolveTargetLanguage(target));

export const askAi: Handlers['ai:ask'] = async ({ text, customPrompt }, sender) => {
  const { ai } = await getSettings();
  const provider = getAiProvider(ai.provider);
  const prompt = (customPrompt?.trim() || buildPrompt(ai.promptTemplate, text.trim())).slice(
    0,
    8000,
  );

  if (provider.buildUrl) {
    await openTabNextTo(provider.buildUrl(prompt), sender);
    return;
  }
  if (provider.inject) {
    const tab = await openTabNextTo(provider.inject.url, sender);
    if (tab.id !== undefined) await queuePromptInjection(tab.id, prompt, provider.inject);
  }
};

export const askAiInline: Handlers['ai:inline'] = async ({ text, instruction }) => {
  const { ai } = await getSettings();
  return askInlineAi(text, instruction, ai);
};

export const spellCheck: Handlers['spell:check'] = async ({ text, language }) => {
  const { spell } = await getSettings();
  return checkSpelling(text, language === 'auto' ? spell.language : language, spell.serverUrl);
};

export const writeClipboardText: Handlers['clipboard:write-text'] = async ({ text }) => {
  await ensureOffscreenDocument();
  await sendToOffscreen('offscreen:clipboard', { text });
};

export const openOptions: Handlers['options:open'] = async ({ section }) => {
  if (!section) {
    await chrome.runtime.openOptionsPage();
    return;
  }
  await chrome.tabs.create({ url: chrome.runtime.getURL(`options/index.html#${section}`) });
};
