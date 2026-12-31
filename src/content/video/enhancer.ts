import { errorMessage, sendToBackground } from '@/shared/messages';
import type { VideoSettings } from '@/storage/schema';
import {
  clampVideoSpeed,
  getSiteVideoSpeeds,
  normalizeVideoHost,
  setSiteVideoSpeed,
  watchSiteVideoSpeeds,
} from '@/storage/videoSpeeds';
import { rafThrottle } from '@/utils/timing';
import { getTahoeHost } from '../ui/host';
import { createIcon } from '../ui/icons';
import { clampToViewport } from '../ui/position';

interface BoostChain {
  ctx: AudioContext;
  gain: GainNode;
  boostPct: number;
}

const BOOST_STEPS = [100, 150, 200, 300] as const;

function findVideoAtPoint(x: number, y: number): HTMLVideoElement | null {
  const stack = document.elementsFromPoint(x, y);
  for (const el of stack) {
    if (el instanceof HTMLVideoElement) {
      const rect = el.getBoundingClientRect();
      if (rect.width >= 200 && rect.height >= 120 && el.readyState >= 1) return el;
    }
  }
  // Fallback: check bounding rects of page <video> elements (some players put transparent overlays above video)
  for (const video of document.querySelectorAll('video')) {
    if (video.readyState < 1) continue;
    const rect = video.getBoundingClientRect();
    if (rect.width < 200 || rect.height < 120) continue;
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return video;
    }
  }
  return null;
}

/**
 * Floating macOS Liquid Glass Video Enhancer pill on `<video>` hover + Per-Site Speed Memory:
 * - Clean 1-click frame screenshot (no player HUD, copied to clipboard or saved as PNG)
 * - Smooth playback speed control (`0.25x` – `4.0x`, buttons + scroll wheel + click to reset)
 * - Automatic per-site playback speed persistence (remembers e.g. YouTube 1.5x, Twitch 1x)
 * - Volume boost (`100%` – `300%`) via Web Audio API GainNode
 */
export class VideoEnhancerController {
  private settings: VideoSettings;
  private readonly host = normalizeVideoHost(window.location.hostname);
  private savedSiteSpeed: number | null = null;
  private bar: HTMLDivElement | null = null;
  private speedLabel: HTMLButtonElement | null = null;
  private boostBtn: HTMLButtonElement | null = null;
  private currentVideo: HTMLVideoElement | null = null;
  private insideBar = false;
  private hideTimer: number | undefined;
  private readonly boostMap = new WeakMap<HTMLVideoElement, BoostChain>();
  private readonly appliedSrcMap = new WeakMap<HTMLVideoElement, string>();
  private readonly unwatchSpeeds: () => void;
  private readonly observer: MutationObserver;

  private readonly onPointerMove: (e: PointerEvent) => void;
  private readonly onViewportChange: () => void;
  private readonly onMediaLoadOrPlay: (e: Event) => void;
  private readonly onRateChange: (e: Event) => void;

  constructor(settings: VideoSettings) {
    this.settings = settings;

    this.onPointerMove = rafThrottle((e: PointerEvent) => {
      if (!this.settings.enhancer) return;
      const host = getTahoeHost();
      if (host.containsEvent(e)) {
        this.cancelHide();
        return;
      }
      const video = findVideoAtPoint(e.clientX, e.clientY);
      if (video) {
        this.cancelHide();
        this.showFor(video);
      } else if (this.currentVideo && !this.insideBar) {
        this.scheduleHide();
      }
    });

    this.onViewportChange = rafThrottle(() => {
      if (!this.currentVideo || !this.bar) return;
      if (!this.currentVideo.isConnected) {
        this.hide();
        return;
      }
      this.positionBar();
    });

    this.onMediaLoadOrPlay = (e: Event) => {
      if (!this.settings.rememberSpeedBySite || this.savedSiteSpeed === null) return;
      if (e.target instanceof HTMLVideoElement) {
        this.applySavedSpeedToVideo(e.target, false);
      }
    };

    this.onRateChange = (e: Event) => {
      if (e.target instanceof HTMLVideoElement && e.target === this.currentVideo) {
        this.syncReadouts();
      }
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

    document.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.addEventListener('loadedmetadata', this.onMediaLoadOrPlay, true);
    document.addEventListener('play', this.onMediaLoadOrPlay, true);
    document.addEventListener('ratechange', this.onRateChange, true);
    window.addEventListener('scroll', this.onViewportChange, { passive: true, capture: true });
    window.addEventListener('resize', this.onViewportChange, { passive: true });

    this.unwatchSpeeds = watchSiteVideoSpeeds((speeds) => {
      this.savedSiteSpeed = this.host ? (speeds[this.host] ?? null) : null;
      if (this.settings.rememberSpeedBySite && this.savedSiteSpeed !== null) {
        this.applySavedSpeedToAll(true);
      }
      this.syncReadouts();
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
      video.playbackRate = this.savedSiteSpeed;
    }
    if (video === this.currentVideo) this.syncReadouts();
  }

  updateSettings(settings: VideoSettings): void {
    const prevRemember = this.settings.rememberSpeedBySite;
    this.settings = settings;
    if (!settings.enhancer) this.hide();
    if (!prevRemember && settings.rememberSpeedBySite && this.savedSiteSpeed !== null) {
      this.applySavedSpeedToAll(true);
    }
    this.syncReadouts();
  }

  private ensureBar(): HTMLDivElement {
    if (this.bar) return this.bar;
    const host = getTahoeHost();

    const bar = document.createElement('div');
    bar.className = 'bp-glass bp-video-bar bp-animated';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Инструменты видео');

    bar.addEventListener('pointerenter', () => {
      this.insideBar = true;
      this.cancelHide();
    });
    bar.addEventListener('pointerleave', () => {
      this.insideBar = false;
      this.scheduleHide();
    });
    bar.addEventListener('click', (e) => e.stopPropagation());

    // 1. Clean video frame screenshot
    const shotBtn = document.createElement('button');
    shotBtn.type = 'button';
    shotBtn.className = 'bp-icon-btn';
    shotBtn.style.width = '30px';
    shotBtn.style.height = '28px';
    shotBtn.title = 'Скриншот чистого кадра (клик — в буфер, Shift+клик — скачать PNG)';
    shotBtn.appendChild(createIcon('camera', 16));
    shotBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      void this.captureFrame(e.shiftKey, shotBtn);
    });

    const div1 = document.createElement('span');
    div1.className = 'bp-divider';

    // 2. Speed controls: - | 1.0x | +
    const slowerBtn = document.createElement('button');
    slowerBtn.type = 'button';
    slowerBtn.className = 'bp-video-step';
    slowerBtn.textContent = '−';
    slowerBtn.title = 'Замедлить на 0.25×';
    slowerBtn.addEventListener('click', () => this.adjustSpeed(-0.25));

    const speedVal = document.createElement('button');
    speedVal.type = 'button';
    speedVal.className = 'bp-video-val';
    speedVal.title = 'Скорость воспроизведения (клик — сброс 1.0×, колесо — шаг 0.25×)';
    speedVal.addEventListener('click', () => this.setSpeed(1));
    speedVal.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.adjustSpeed(e.deltaY < 0 ? 0.25 : -0.25);
      },
      { passive: false },
    );

    const fasterBtn = document.createElement('button');
    fasterBtn.type = 'button';
    fasterBtn.className = 'bp-video-step';
    fasterBtn.textContent = '+';
    fasterBtn.title = 'Ускорить на 0.25×';
    fasterBtn.addEventListener('click', () => this.adjustSpeed(0.25));

    const div2 = document.createElement('span');
    div2.className = 'bp-divider';

    // 3. Volume Boost (100% -> 150% -> 200% -> 300%)
    const boostBtn = document.createElement('button');
    boostBtn.type = 'button';
    boostBtn.className = 'bp-video-val';
    boostBtn.title = 'Буст громкости (клик — переключить 100/150/200/300%)';
    boostBtn.addEventListener('click', () => this.cycleVolumeBoost());

    bar.append(shotBtn, div1, slowerBtn, speedVal, fasterBtn, div2, boostBtn);
    host.layer.appendChild(bar);

    this.bar = bar;
    this.speedLabel = speedVal;
    this.boostBtn = boostBtn;
    return bar;
  }

  private showFor(video: HTMLVideoElement): void {
    const same = this.currentVideo === video;
    this.currentVideo = video;
    const bar = this.ensureBar();
    this.syncReadouts();
    this.positionBar();

    if (!same || bar.dataset.open !== 'true') {
      requestAnimationFrame(() => {
        if (this.currentVideo && this.bar) this.bar.dataset.open = 'true';
      });
    }
  }

  private syncReadouts(): void {
    const video = this.currentVideo;
    if (!video) return;
    if (this.speedLabel) {
      const rate = Number(video.playbackRate.toFixed(2));
      this.speedLabel.textContent = `${rate}×`;
      this.speedLabel.dataset.active = String(rate !== 1);
      const savedHint =
        this.settings.rememberSpeedBySite && this.savedSiteSpeed !== null && this.host
          ? ` · сохранено для ${this.host}: ${this.savedSiteSpeed}×`
          : '';
      this.speedLabel.title = `Скорость воспроизведения (клик — 1.0×, колесо — шаг 0.25×)${savedHint}`;
    }
    if (this.boostBtn) {
      const boost = this.boostMap.get(video)?.boostPct ?? 100;
      this.boostBtn.textContent = '';
      this.boostBtn.append(createIcon('volume', 14), document.createTextNode(`${boost}%`));
      this.boostBtn.dataset.active = String(boost > 100);
    }
  }

  private positionBar(): void {
    if (!this.bar || !this.currentVideo) return;
    const rect = this.currentVideo.getBoundingClientRect();
    if (rect.width < 200 || rect.height < 120) {
      this.hide();
      return;
    }
    const w = this.bar.offsetWidth || 210;
    const h = this.bar.offsetHeight || 36;
    const pos = clampToViewport(rect.right - w - 12, rect.top + 12, w, h);
    this.bar.style.left = `${pos.left}px`;
    this.bar.style.top = `${pos.top}px`;
  }

  private setSpeed(rate: number): void {
    const video = this.currentVideo;
    if (!video) return;
    const clamped = clampVideoSpeed(rate);
    video.playbackRate = clamped;
    const srcKey = video.currentSrc || video.src || `${video.duration || 0}`;
    this.appliedSrcMap.set(video, srcKey);

    if (this.settings.rememberSpeedBySite && this.host) {
      this.savedSiteSpeed = clamped;
      void setSiteVideoSpeed(this.host, clamped);
    }
    this.syncReadouts();
  }

  private adjustSpeed(delta: number): void {
    const video = this.currentVideo;
    if (!video) return;
    this.setSpeed(video.playbackRate + delta);
  }

  private cycleVolumeBoost(): void {
    const video = this.currentVideo;
    if (!video) return;
    const existing = this.boostMap.get(video);
    const curPct = existing?.boostPct ?? 100;
    const nextIdx =
      (BOOST_STEPS.indexOf(curPct as (typeof BOOST_STEPS)[number]) + 1) % BOOST_STEPS.length;
    const nextPct = BOOST_STEPS[nextIdx] ?? 100;

    if (existing) {
      if (existing.ctx.state === 'suspended') void existing.ctx.resume();
      existing.gain.gain.setTargetAtTime(nextPct / 100, existing.ctx.currentTime, 0.02);
      existing.boostPct = nextPct;
      this.syncReadouts();
      return;
    }

    if (nextPct === 100) return;

    try {
      const ctx = new AudioContext();
      const src = ctx.createMediaElementSource(video);
      const gain = ctx.createGain();
      gain.gain.value = nextPct / 100;
      src.connect(gain);
      gain.connect(ctx.destination);
      if (ctx.state === 'suspended') void ctx.resume();
      this.boostMap.set(video, { ctx, gain, boostPct: nextPct });
      this.syncReadouts();
      getTahoeHost().toast(`Громкость видео: ${nextPct}%`, 'success');
    } catch {
      getTahoeHost().toast(
        'Сайт ограничивает Web Audio для этого видео — используйте Pulse+ для усиления звука вкладки',
        'info',
      );
    }
  }

  private async captureFrame(forceDownload: boolean, btn: HTMLButtonElement): Promise<void> {
    const video = this.currentVideo;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      getTahoeHost().toast('Кадр видео ещё не загружен', 'error');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Не удалось захватить кадр');

      if (!forceDownload && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          btn.dataset.success = 'true';
          getTahoeHost().toast(
            `Кадр ${canvas.width}×${canvas.height} скопирован в буфер`,
            'success',
          );
          window.setTimeout(() => {
            delete btn.dataset.success;
          }, 1400);
          return;
        } catch {
          /* fall through to download */
        }
      }

      const dataUrl = canvas.toDataURL('image/png');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      await sendToBackground('image:download', {
        url: dataUrl,
        filename: `video-frame-${stamp}.png`,
      });
      btn.dataset.success = 'true';
      getTahoeHost().toast(`Кадр ${canvas.width}×${canvas.height} сохранён`, 'success');
      window.setTimeout(() => {
        delete btn.dataset.success;
      }, 1400);
    } catch (err) {
      getTahoeHost().toast(`Не удалось снять кадр (возможно, DRM): ${errorMessage(err)}`, 'error');
    }
  }

  private scheduleHide(): void {
    this.cancelHide();
    this.hideTimer = window.setTimeout(() => this.hide(), 260);
  }

  private cancelHide(): void {
    if (this.hideTimer !== undefined) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = undefined;
    }
  }

  private hide(): void {
    this.cancelHide();
    this.currentVideo = null;
    if (this.bar) this.bar.dataset.open = 'false';
  }

  destroy(): void {
    this.hide();
    this.bar?.remove();
    this.bar = null;
    this.observer.disconnect();
    this.unwatchSpeeds();
    document.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('loadedmetadata', this.onMediaLoadOrPlay, true);
    document.removeEventListener('play', this.onMediaLoadOrPlay, true);
    document.removeEventListener('ratechange', this.onRateChange, true);
    window.removeEventListener('scroll', this.onViewportChange, true);
    window.removeEventListener('resize', this.onViewportChange);
  }
}
