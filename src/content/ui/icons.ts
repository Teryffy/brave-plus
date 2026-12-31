import {
  BookPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Copy,
  Download,
  Ellipsis,
  ExternalLink,
  Gauge,
  Globe,
  LoaderCircle,
  QrCode,
  ScanText,
  Scissors,
  Search,
  Send,
  Sparkles,
  Volume2,
  X,
  type IconNode,
} from 'lucide';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const ICONS = {
  search: Search,
  download: Download,
  ocr: ScanText,
  copyImage: ClipboardCopy,
  copy: Copy,
  more: Ellipsis,
  translate: Globe,
  ai: Sparkles,
  check: Check,
  close: X,
  spinner: LoaderCircle,
  addWord: BookPlus,
  collapse: ChevronUp,
  expand: ChevronDown,
  external: ExternalLink,
  send: Send,
  camera: Camera,
  scissors: Scissors,
  speed: Gauge,
  volume: Volume2,
  qr: QrCode,
} as const satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

/** Renders a thin-stroke Lucide icon as an inline SVG element (18–20px). */
export function createIcon(name: IconName, size = 18, strokeWidth = 1.75): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(strokeWidth));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('bp-icon');
  if (name === 'spinner') svg.classList.add('bp-spin');

  for (const [tag, attrs] of ICONS[name]) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined) child.setAttribute(key, String(value));
    }
    svg.appendChild(child);
  }
  return svg;
}
