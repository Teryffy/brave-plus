import { getSettings } from '@/storage/settings';
import { analyzeRemoval, chooseReturnTarget, recordActivation } from './returnLogic';
import { resetTabState, withTabState } from './tabState';

/**
 * Smart Tab Return: after closing the active tab, go back to the tab the user
 * came from instead of the browser's default neighbour.
 *
 * History is tracked even while the feature is disabled so it works instantly
 * once enabled, but tab focus is only changed when the setting is on.
 */
const SUPPRESS_MS = 600;

async function openTabIds(windowId: number): Promise<Set<number>> {
  const tabs = await chrome.tabs.query({ windowId });
  return new Set(tabs.flatMap((tab) => (tab.id === undefined ? [] : [tab.id])));
}

function onActivated({ tabId, windowId }: chrome.tabs.OnActivatedInfo) {
  const at = Date.now();
  void withTabState((state) => recordActivation(state, windowId, tabId, at));
}

function onCreated(tab: chrome.tabs.Tab) {
  const createdAt = Date.now();
  if (tab.id === undefined) return;
  const tabId = tab.id;
  void withTabState((state) => {
    const lastActive = state.history[String(tab.windowId)]?.at(-1)?.tabId ?? null;
    state.meta[tabId] = { sourceTabId: tab.openerTabId ?? lastActive, createdAt };
  });
}

function onRemoved(tabId: number, { windowId, isWindowClosing }: chrome.tabs.OnRemovedInfo) {
  const removedAt = Date.now();
  void withTabState(async (state) => {
    const key = String(windowId);
    const meta = state.meta[tabId];
    if (meta) meta.closedAt = removedAt;

    if (isWindowClosing) {
      Reflect.deleteProperty(state.history, key);
      Reflect.deleteProperty(state.suppress, key);
      return;
    }

    const history = state.history[key] ?? [];
    const analysis = analyzeRemoval(history, tabId, removedAt);
    state.history[key] = history.filter((entry) => entry.tabId !== tabId);

    const { tabs } = await getSettings();
    if (!tabs.smartReturn || tabs.mode === 'default') return;

    const open = await openTabIds(windowId);
    open.delete(tabId);
    const target = chooseReturnTarget(state, tabId, tabs.mode, analysis, (id) => open.has(id));
    if (target === null) return;

    // Drop the browser's automatic neighbour pick from history and ignore it if it is still in flight.
    const auto = new Set(analysis.autoActivations.map((entry) => entry.tabId));
    const currentHistory = state.history[key] ?? [];
    state.history[key] = currentHistory.filter(
      (entry) => !auto.has(entry.tabId) || entry.tabId === target,
    );
    state.suppress[key] = { until: removedAt + SUPPRESS_MS, allowTabId: target };

    await chrome.tabs.update(target, { active: true }).catch(() => undefined);
  });
}

function onReplaced(addedTabId: number, removedTabId: number) {
  void withTabState((state) => {
    const meta = state.meta[removedTabId];
    if (meta) {
      state.meta[addedTabId] = meta;
      Reflect.deleteProperty(state.meta, removedTabId);
    }
    for (const m of Object.values(state.meta)) {
      if (m.sourceTabId === removedTabId) m.sourceTabId = addedTabId;
    }
    for (const list of Object.values(state.history)) {
      for (const entry of list) {
        if (entry.tabId === removedTabId) entry.tabId = addedTabId;
        if (entry.previousTabId === removedTabId) entry.previousTabId = addedTabId;
      }
    }
  });
}

function onDetached(tabId: number, { oldWindowId }: chrome.tabs.OnDetachedInfo) {
  void withTabState((state) => {
    const key = String(oldWindowId);
    const list = state.history[key];
    if (list) state.history[key] = list.filter((entry) => entry.tabId !== tabId);
  });
}

/** Seeds history with the currently active tabs (after install or browser start). */
export async function seedTabState(reset: boolean): Promise<void> {
  if (reset) await resetTabState();
  const active = await chrome.tabs.query({ active: true });
  const now = Date.now();
  await withTabState((state) => {
    for (const tab of active) {
      if (tab.id !== undefined) recordActivation(state, tab.windowId, tab.id, now);
    }
  });
}

export function registerSmartTabReturn(): void {
  chrome.tabs.onActivated.addListener(onActivated);
  chrome.tabs.onCreated.addListener(onCreated);
  chrome.tabs.onRemoved.addListener(onRemoved);
  chrome.tabs.onReplaced.addListener(onReplaced);
  chrome.tabs.onDetached.addListener(onDetached);
}
