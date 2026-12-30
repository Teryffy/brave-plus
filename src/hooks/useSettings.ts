import { useCallback, useEffect, useState } from 'react';
import {
  applyPatch,
  DEFAULT_SETTINGS,
  getSettings,
  resetSettings,
  updateSettings,
  watchSettings,
  type Settings,
  type SettingsPatch,
} from '@/storage/settings';

export interface UseSettingsResult {
  settings: Settings;
  loaded: boolean;
  patch: (delta: SettingsPatch) => void;
  replace: (next: Settings) => void;
  reset: () => Promise<void>;
}

/**
 * Loads, watches, and updates `chrome.storage.sync` settings with optimistic UI
 * updates and applies the active visual preset, theme, accent, blur and radius
 * directly onto `document.documentElement`.
 */
export function useSettings(): UseSettingsResult {
  const [settings, setSettings] = useState<Settings>(() => structuredClone(DEFAULT_SETTINGS));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const initial = await getSettings();
      if (!active) return;
      setSettings(initial);
      setLoaded(true);
    })();
    const unwatch = watchSettings((next) => {
      setSettings(next);
    });
    return () => {
      active = false;
      unwatch();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const syncAppearance = () => {
      const { appearance } = settings;
      const resolved =
        appearance.theme === 'system' ? (mq.matches ? 'dark' : 'light') : appearance.theme;

      if (appearance.theme === 'system') {
        delete root.dataset.theme;
      } else {
        root.dataset.theme = appearance.theme;
      }
      root.dataset.resolvedTheme = resolved;
      root.dataset.preset = appearance.preset;
      root.dataset.accent = appearance.accent;
      root.dataset.radius = appearance.radiusScale;
      root.dataset.animations = String(appearance.animations);

      const blurPx =
        appearance.preset === 'retro' || appearance.preset === 'oled-noir'
          ? 0
          : Math.max(0, Math.min(40, appearance.blurStrength));
      root.style.setProperty('--bp-blur', `${blurPx}px`);
      root.style.setProperty(
        '--bp-font-scale',
        String(Math.max(0.85, Math.min(1.2, appearance.fontScale / 100))),
      );
    };

    syncAppearance();
    mq.addEventListener('change', syncAppearance);
    return () => mq.removeEventListener('change', syncAppearance);
  }, [settings]);

  const patch = useCallback((delta: SettingsPatch) => {
    setSettings((prev) => applyPatch(prev, delta));
    void updateSettings(delta);
  }, []);

  const replace = useCallback((next: Settings) => {
    setSettings(next);
  }, []);

  const reset = useCallback(async () => {
    const defaults = await resetSettings();
    setSettings(defaults);
  }, []);

  return { settings, loaded, patch, replace, reset };
}
