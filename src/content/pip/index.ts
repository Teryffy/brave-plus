import type { VideoSettings } from '@/storage/schema';

const SUPPORTED_HOSTS = [
  /(^|\.)youtube\.com$/,
  /(^|\.)twitch\.tv$/,
  /(^|\.)kick\.com$/,
  /(^|\.)vimeo\.com$/,
];

function isSupportedVideoSite(hostname: string): boolean {
  return SUPPORTED_HOSTS.some((pattern) => pattern.test(hostname));
}

function findPlayingVideo(): HTMLVideoElement | null {
  const videos = [...document.querySelectorAll('video')].filter(
    (v) => !v.paused && !v.ended && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0,
  );
  if (videos.length === 0) return null;
  videos.sort((a, b) => {
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    return br.width * br.height - ar.width * ar.height;
  });
  return videos[0] ?? null;
}

/**
 * Automatic Picture-in-Picture for YouTube, Twitch, Kick and Vimeo.
 *
 * Uses two complementary mechanisms:
 * 1. Media Session `enterpictureinpicture` handler (Chromium's official Auto-PiP API
 *    triggered by the browser on tab switch when media is playing).
 * 2. `visibilitychange` listener that attempts PiP entry when hiding the tab and
 *    automatically exits PiP as soon as the user returns to the tab.
 */
export class AutoPipController {
  private settings: VideoSettings;
  private readonly supported: boolean;
  private autoEntered = false;
  private mediaSessionBound = false;

  private readonly onVisibilityChange: () => void;
  private readonly onPlayCapture: (event: Event) => void;
  private readonly onLeavePip: () => void;

  constructor(settings: VideoSettings) {
    this.settings = settings;
    this.supported =
      isSupportedVideoSite(window.location.hostname) && document.pictureInPictureEnabled;

    this.onVisibilityChange = () => {
      if (!this.supported || !this.settings.autoPip) return;
      if (document.visibilityState === 'hidden') {
        void this.enterPip();
      } else if (document.visibilityState === 'visible') {
        void this.exitPipIfNeeded();
      }
    };

    this.onPlayCapture = (event: Event) => {
      if (!this.supported || !this.settings.autoPip) return;
      if (event.target instanceof HTMLVideoElement) {
        event.target.disablePictureInPicture = false;
        this.bindMediaSession();
      }
    };

    this.onLeavePip = () => {
      this.autoEntered = false;
    };

    if (this.supported) {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      document.addEventListener('play', this.onPlayCapture, true);
      document.addEventListener('leavepictureinpicture', this.onLeavePip, true);
      if (this.settings.autoPip) this.bindMediaSession();
    }
  }

  updateSettings(settings: VideoSettings): void {
    this.settings = settings;
    if (!this.supported) return;
    if (settings.autoPip) {
      this.bindMediaSession();
    } else {
      this.unbindMediaSession();
    }
  }

  private bindMediaSession(): void {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('enterpictureinpicture' as MediaSessionAction, () => {
        if (!this.settings.autoPip) return;
        void this.enterPip();
      });
      this.mediaSessionBound = true;
    } catch {
      // Browser version does not support automatic enterpictureinpicture action.
    }
  }

  private unbindMediaSession(): void {
    if (!this.mediaSessionBound || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('enterpictureinpicture' as MediaSessionAction, null);
    } catch {
      /* ignore */
    }
    this.mediaSessionBound = false;
  }

  private async enterPip(): Promise<void> {
    if (document.pictureInPictureElement) return;
    const video = findPlayingVideo();
    if (!video) return;
    try {
      video.disablePictureInPicture = false;
      await video.requestPictureInPicture();
      this.autoEntered = true;
    } catch {
      // Chromium may block programmatic PiP on visibilitychange without user gesture
      // unless site Auto-PiP permission is granted via Media Session.
    }
  }

  private async exitPipIfNeeded(): Promise<void> {
    if (!document.pictureInPictureElement) {
      this.autoEntered = false;
      return;
    }
    // Exit PiP automatically when returning to the video tab.
    if (this.autoEntered || this.settings.autoPip) {
      this.autoEntered = false;
      try {
        await document.exitPictureInPicture();
      } catch {
        /* ignore if already closed */
      }
    }
  }

  destroy(): void {
    if (!this.supported) return;
    this.unbindMediaSession();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('play', this.onPlayCapture, true);
    document.removeEventListener('leavepictureinpicture', this.onLeavePip, true);
  }
}
