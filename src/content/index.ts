import { getSettings, watchSettings, type Settings } from '@/storage/settings';
import { setUiLocale } from '@/utils/i18n';
import { ImageToolsController } from './imageTools';
import { AutoPipController } from './pip';
import { SearchHelperController } from './search';
import { ScreenSnipController } from './snip';
import { SpellCheckController } from './spell';
import { TextToolsController } from './textTools';
import { getTahoeHost } from './ui/host';
import { VideoEnhancerController } from './video/enhancer';

const INIT_FLAG = '__BRAVE_PLUS_INITIALIZED__';

async function bootstrap(): Promise<void> {
  const win = window as unknown as Record<string, unknown>;
  if (win[INIT_FLAG]) return;
  win[INIT_FLAG] = true;

  const settings = await getSettings();
  setUiLocale(settings.appearance.locale);
  const host = getTahoeHost();
  host.applyAppearance(settings.appearance);

  const imageTools = new ImageToolsController(settings.imageTools);
  const textTools = new TextToolsController(settings.textTools, settings.ai);
  const autoPip = new AutoPipController(settings.video);
  const videoEnhancer = new VideoEnhancerController(settings.video);
  const spellCheck = new SpellCheckController(settings.spell);
  const searchHelper = new SearchHelperController(settings.search);
  new ScreenSnipController(imageTools.getOcrModal());

  const applySettings = (next: Settings) => {
    setUiLocale(next.appearance.locale);
    host.applyAppearance(next.appearance);
    imageTools.updateSettings(next.imageTools);
    textTools.updateSettings(next.textTools, next.ai);
    autoPip.updateSettings(next.video);
    videoEnhancer.updateSettings(next.video);
    spellCheck.updateSettings(next.spell);
    searchHelper.updateSettings(next.search);
  };

  watchSettings(applySettings);
}

void bootstrap();
