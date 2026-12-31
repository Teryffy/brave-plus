import type { VideoSettings } from '@/storage/schema';
import {
  clampVideoSpeed,
  getSiteVideoSpeeds,
  normalizeVideoHost,
  setSiteVideoSpeed,
  watchSiteVideoSpeeds,
} from '@/storage/videoSpeeds';

/**
 * Silent, zero-overlay Per-Site Video Speed Memory:
 * - Never renders any floating bar or HUD over videos.
 * - Whenever the user adjusts playback speed inside a site's native video player
 *   (e.g. YouTube menu or Shift+>/<), remembers that rate for the current hostname.
 * - Automatically restores the saved playback speed on subsequent videos & visits
 *   (including YouTube SPA navigations).
 */
export class VideoEnhancerController {
  private settings: VideoSettings;
  private readonly host = normalizeVideoHost(window.location.hostname);
  private savedSiteSpeed: number | null = null;
  private readonly appliedSrcMap = new WeakMap<HTMLVideoElement, string>();
  private readonly internalSetUntil = new WeakMap<HTMLVideoElement, number>();
  private readonly unwatchSpeeds: () => void;
  private readonly observer: MutationObserver;
  private saveTimer: number | undefined;

  private readonly onMediaLoadOrPlay: (e: Event) => void;
  private readonly onRateChange: (e: Event) => void;

  constructor(settings: VideoSettings) {
    this.settings = settings;

    this.onMediaLoadOrPlay = (e: Event) => {
      if (!this.settings.rememberSpeedBySite || this.savedSiteSpeed === null) return;
      if (e.target instanceof HTMLVideoElement) {
        this.applySavedSpeedToVideo(e.target, false);
      }
    };

    this.onRateChange = (e: Event) => {
      if (!this.settings.rememberSpeedBySite || !this.host) return;
      if (!(e.target instanceof HTMLVideoElement)) return;
      const video = e.target;
      // Ignore rate changes triggered by our own restore or unready/ad clips
      const until = this.internalSetUntil.get(video) ?? 0;
      if (performance.now() < until || video.readyState < 1) return;

      const rate = clampVideoSpeed(video.playbackRate);
      if (this.savedSiteSpeed !== null && Math.abs(rate - this.savedSiteSpeed) < 0.01) return;

      // Debounce so transient player resets during navigation don't clobber saved rate
      window.clearTimeout(this.saveTimer);
      this.saveTimer = window.setTimeout(() => {
        if (!video.isConnected || !this.settings.rememberSpeedBySite) return;
        const settled = clampVideoSpeed(video.playbackRate);
        this.savedSiteSpeed = settled;
        const srcKey = video.currentSrc || video.src || `${video.duration || 0}`;
        this.appliedSrcMap.set(video, srcKey);
        void setSiteVideoSpeed(this.host, settled);
      }, 280);
    };

    this.observer = new MutationObserver((records) => {
      if (!this.settings.rememberSpeedBySite || this.savedSiteSpeed === null) return;
      for (const rec of records) {
        for (const node of rec.addedNodes) {
          if (node instanceof HTMLVideoElement) {
            this.applySavedSpeedToVideo(node, false);
          } else if (node instanceof Element && node.querySelector('video')) {
            for (const video of node.querySelectorAll('video')) {
              this.applySavedSpeedToVideo(video, false);
            }
          }
        }
      }
    });

    if (document.documentElement) {
      this.observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    document.addEventListener('loadedmetadata', this.onMediaLoadOrPlay, true);
    document.addEventListener('play', this.onMediaLoadOrPlay, true);
    document.addEventListener('ratechange', this.onRateChange, true);

    this.unwatchSpeeds = watchSiteVideoSpeeds((speeds) => {
      this.savedSiteSpeed = this.host ? (speeds[this.host] ?? null) : null;
      if (this.settings.rememberSpeedBySite && this.savedSiteSpeed !== null) {
        this.applySavedSpeedToAll(true);
      }
    });

    void this.loadInitialSiteSpeed();
  }

  private async loadInitialSiteSpeed(): Promise<void> {
    if (!this.host) return;
    const speeds = await getSiteVideoSpeeds();
    this.savedSiteSpeed = speeds[this.host] ?? null;
    if (this.settings.rememberSpeedBySite && this.savedSiteSpeed !== null) {
      this.applySavedSpeedToAll(true);
    }
  }

  private applySavedSpeedToAll(force: boolean): void {
    for (const video of document.querySelectorAll('video')) {
      this.applySavedSpeedToVideo(video, force);
    }
  }

  private applySavedSpeedToVideo(video: HTMLVideoElement, force: boolean): void {
    if (!this.settings.rememberSpeedBySite || this.savedSiteSpeed === null) return;
    const srcKey = video.currentSrc || video.src || `${video.duration || 0}`;
    const lastKey = this.appliedSrcMap.get(video);
    if (!force && lastKey === srcKey) return;
    this.appliedSrcMap.set(video, srcKey);

    if (Math.abs(video.playbackRate - this.savedSiteSpeed) > 0.01) {
      this.internalSetUntil.set(video, performance.now() + 450);
      video.playbackRate = this.savedSiteSpeed;
    }
  }

  updateSettings(settings: VideoSettings): void {
    const prevRemember = this.settings.rememberSpeedBySite;
    this.settings = settings;
    if (!prevRemember && settings.rememberSpeedBySite && this.savedSiteSpeed !== null) {
      this.applySavedSpeedToAll(true);
    }
  }

  destroy(): void {
    window.clearTimeout(this.saveTimer);
    this.observer.disconnect();
    this.unwatchSpeeds();
    document.removeEventListener('loadedmetadata', this.onMediaLoadOrPlay, true);
    document.removeEventListener('play', this.onMediaLoadOrPlay, true);
    document.removeEventListener('ratechange', this.onRateChange, true);
  }
}
