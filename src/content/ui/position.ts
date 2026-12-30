import type { PanelPosition } from '@/storage/schema';

const VIEWPORT_MARGIN = 10;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export interface Point {
  left: number;
  top: number;
}

/** Positions a floating toolbar in the configured corner of a target rect, clamped to viewport. */
export function positionInCorner(
  rect: DOMRect,
  panelWidth: number,
  panelHeight: number,
  corner: PanelPosition,
  inset = 10,
): Point {
  const isRight = corner.endsWith('right');
  const isBottom = corner.startsWith('bottom');

  const rawLeft = isRight ? rect.right - panelWidth - inset : rect.left + inset;
  const rawTop = isBottom ? rect.bottom - panelHeight - inset : rect.top + inset;

  return clampToViewport(rawLeft, rawTop, panelWidth, panelHeight);
}

/** Positions a floating panel above a selection/anchor rect, flipping below if space is tight. */
export function positionAroundRect(
  anchor: DOMRect,
  panelWidth: number,
  panelHeight: number,
  gap = 10,
  prefer: 'above' | 'below' = 'above',
): Point {
  const centeredLeft = anchor.left + anchor.width / 2 - panelWidth / 2;
  const aboveTop = anchor.top - panelHeight - gap;
  const belowTop = anchor.bottom + gap;

  let top: number;
  if (prefer === 'above') {
    top = aboveTop >= VIEWPORT_MARGIN ? aboveTop : belowTop;
  } else {
    top = belowTop + panelHeight <= window.innerHeight - VIEWPORT_MARGIN ? belowTop : aboveTop;
  }
  return clampToViewport(centeredLeft, top, panelWidth, panelHeight);
}

export function clampToViewport(left: number, top: number, width: number, height: number): Point {
  return {
    left: Math.round(clamp(left, VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN)),
    top: Math.round(clamp(top, VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN)),
  };
}
