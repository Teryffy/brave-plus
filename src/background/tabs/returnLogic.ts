import type { TabReturnMode } from '@/storage/schema';
import type { Activation, TabState } from './tabState';

/**
 * Pure decision logic for Smart Tab Return — no chrome.* calls, easy to reason about.
 */

/** Activations closer than this to the removal are treated as the browser's automatic pick. */
export const AUTO_ACTIVATION_WINDOW_MS = 150;

export function recordActivation(state: TabState, windowId: number, tabId: number, at: number) {
  const key = String(windowId);
  const list = state.history[key] ?? [];
  const suppression = state.suppress[key];
  if (suppression && at <= suppression.until && tabId !== suppression.allowTabId) return;

  const previous = list.at(-1);
  if (previous?.tabId === tabId) return;
  const next = list.filter((entry) => entry.tabId !== tabId);
  next.push({ tabId, previousTabId: previous?.tabId ?? null, at });
  state.history[key] = next;
}

export interface RemovalAnalysis {
  /** The removed tab was the active tab of its window. */
  wasActive: boolean;
  /** Activations that happened because the browser auto-selected a neighbour. */
  autoActivations: Activation[];
  /** History entries that happened while/before the removed tab was active. */
  earlier: Activation[];
}

export function analyzeRemoval(
  history: Activation[],
  tabId: number,
  removedAt: number,
): RemovalAnalysis {
  const removed = history.find((entry) => entry.tabId === tabId);
  if (!removed) return { wasActive: false, autoActivations: [], earlier: [] };

  const later = history.filter((entry) => entry.at > removed.at);
  const earlier = history.filter((entry) => entry.at < removed.at);
  const auto = later.filter((entry) => Math.abs(entry.at - removedAt) <= AUTO_ACTIVATION_WINDOW_MS);
  // Active if nothing was activated after it, except the browser's own instant pick.
  const wasActive = later.length === auto.length && auto.length <= 1;
  return { wasActive, autoActivations: auto, earlier };
}

/**
 * Picks the tab to return to. `exists` reports whether a tab is still open in the window.
 */
export function chooseReturnTarget(
  state: TabState,
  tabId: number,
  mode: TabReturnMode,
  analysis: RemovalAnalysis,
  exists: (tabId: number) => boolean,
): number | null {
  if (mode === 'default' || !analysis.wasActive) return null;

  if (mode === 'source') {
    const seen = new Set<number>([tabId]);
    let source = state.meta[tabId]?.sourceTabId ?? null;
    // Follow the chain when the source itself was closed earlier (closing several tabs in a row).
    while (source !== null && !seen.has(source)) {
      if (exists(source)) return source;
      seen.add(source);
      source = state.meta[source]?.sourceTabId ?? null;
    }
  }

  for (let i = analysis.earlier.length - 1; i >= 0; i--) {
    const candidate = analysis.earlier[i]!.tabId;
    if (candidate !== tabId && exists(candidate)) return candidate;
  }
  return null;
}
