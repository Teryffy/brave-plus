const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
};

const KNOWN_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'avif',
  'svg',
  'bmp',
  'ico',
  'jfif',
]);

// Characters forbidden by Windows/macOS file systems and chrome.downloads.
// eslint-disable-next-line no-control-regex
const ILLEGAL = /[\\/:*?"<>|\u0000-\u001f\u007f]+/g;

export function sanitizeFilename(name: string): string {
  const clean = name
    .replace(ILLEGAL, '_')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 120);
  return clean || 'image';
}

export function mimeFromDataUrl(dataUrl: string): string | null {
  return /^data:([^;,]+)/i.exec(dataUrl)?.[1]?.toLowerCase() ?? null;
}

export function extensionForMime(mime: string | null): string {
  return (mime && MIME_EXTENSIONS[mime]) || 'png';
}

/** Builds a safe download filename for an image URL. */
export function imageFilename(url: string, mime: string | null = null): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  if (url.startsWith('data:') || url.startsWith('blob:')) {
    return `image-${stamp}.${extensionForMime(mime ?? mimeFromDataUrl(url))}`;
  }
  try {
    const { pathname, hostname } = new URL(url);
    const last = decodeURIComponent(pathname.split('/').filter(Boolean).pop() ?? '');
    const dot = last.lastIndexOf('.');
    const ext = dot > 0 ? last.slice(dot + 1).toLowerCase() : '';
    const base = sanitizeFilename(dot > 0 ? last.slice(0, dot) : last || hostname);
    const finalExt = KNOWN_EXTENSIONS.has(ext) ? ext : extensionForMime(mime);
    return `${base}.${finalExt}`;
  } catch {
    return `image-${stamp}.${extensionForMime(mime)}`;
  }
}
