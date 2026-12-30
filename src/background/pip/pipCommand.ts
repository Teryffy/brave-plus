/**
 * Keyboard shortcut (Alt+Shift+P by default) to toggle Picture-in-Picture.
 * A command is a real user gesture, so it works on any site — a reliable
 * manual fallback when automatic PiP is unavailable in the browser.
 */
function togglePictureInPicture(): void {
  if (document.pictureInPictureElement) {
    void document.exitPictureInPicture();
    return;
  }
  const videos = [...document.querySelectorAll('video')].filter((v) => v.readyState >= 2);
  const score = (v: HTMLVideoElement) => {
    const rect = v.getBoundingClientRect();
    return rect.width * rect.height * (v.paused ? 0.1 : 1);
  };
  const video = videos.sort((a, b) => score(b) - score(a))[0];
  if (!video) return;
  video.disablePictureInPicture = false;
  void video.requestPictureInPicture().catch(() => undefined);
}

export function registerPipCommand(): void {
  chrome.commands.onCommand.addListener((command, tab) => {
    if (command !== 'toggle-pip' || tab?.id === undefined) return;
    chrome.scripting
      .executeScript({ target: { tabId: tab.id, allFrames: true }, func: togglePictureInPicture })
      .catch(() => undefined);
  });
}
