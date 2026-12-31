import { isEventMessage } from '@/shared/messages';
import { getSettings, saveSettings } from '@/storage/settings';
import { invalidateSiteIndex } from '@/services/search/siteIndex';
import { registerPromptInjector } from './ai/promptInjector';
import {
  captureVisibleTab,
  downloadImage,
  fetchImage,
  recognizeText,
  recognizeTextWithAi,
  relayOcrProgress,
  scanQrCode,
  searchWithLens,
  takeLensImage,
} from './handlers/images';
import { getTopSites, refreshSiteIndex, suggestSearch } from './handlers/search';
import {
  askAi,
  askAiInline,
  googleSearch,
  openOptions,
  spellCheck,
  translateText,
  writeClipboardText,
} from './handlers/text';
import { registerPipCommand } from './pip/pipCommand';
import { registerMessageRouter } from './router';
import { registerAddressBarFix } from './search/addressBarFix';
import { registerOmnibox } from './search/omnibox';
import { registerSnipCommand } from './snip/snipCommand';
import { registerSmartTabReturn, seedTabState } from './tabs/smartTabReturn';

// All listeners are registered synchronously at the top level so that events
// can wake the service worker (MV3 requirement).

registerMessageRouter({
  'image:download': downloadImage,
  'image:fetch': fetchImage,
  'image:lens': searchWithLens,
  'image:ocr': recognizeText,
  'image:ocr-ai': recognizeTextWithAi,
  'image:qr': scanQrCode,
  'screen:capture-visible': captureVisibleTab,
  'lens:take-image': takeLensImage,
  'text:search': googleSearch,
  'text:translate': translateText,
  'ai:ask': askAi,
  'ai:inline': askAiInline,
  'spell:check': spellCheck,
  'search:suggest': suggestSearch,
  'search:top-sites': getTopSites,
  'search:refresh-index': refreshSiteIndex,
  'clipboard:write-text': writeClipboardText,
  'options:open': openOptions,
});

chrome.runtime.onMessage.addListener((message: unknown) => {
  if (isEventMessage(message) && message.event === 'ocr:progress')
    relayOcrProgress(message.payload);
  return false;
});

registerSmartTabReturn();
registerPromptInjector();
registerOmnibox();
registerPipCommand();
registerSnipCommand();
registerAddressBarFix();

chrome.permissions.onAdded.addListener(({ permissions = [] }) => {
  if (permissions.includes('webNavigation')) registerAddressBarFix();
  if (permissions.includes('history')) invalidateSiteIndex();
});
chrome.permissions.onRemoved.addListener(({ permissions = [] }) => {
  if (permissions.includes('history')) invalidateSiteIndex();
});

chrome.action.onClicked.addListener(() => void chrome.runtime.openOptionsPage());

chrome.runtime.onInstalled.addListener(({ reason }) => {
  void (async () => {
    // Persist normalized settings so new keys from an update get their defaults.
    await saveSettings(await getSettings());
    const isInstall = reason === 'install';
    await seedTabState(isInstall);
    if (isInstall) {
      await chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#welcome') });
    }
  })();
});

chrome.runtime.onStartup.addListener(() => {
  // Tab IDs are not stable across browser restarts.
  void seedTabState(true);
});
