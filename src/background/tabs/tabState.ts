/**
 * Persistent tab-navigation state for Smart Tab Return, stored in
 * `chrome.storage.local`. All mutations go through `withTabState`, which
 * serializes event handlers so interleaved tab events never lose updates.
 */
export interface Activation {
  tabId: number;
  previousTabId: number | null;
  at: number;
}

export interface TabMeta {
  /** Tab that was active (or the opener) when this tab was created. */
  sourceTabId: number | null;
  createdAt: number;
  /** Set when the tab is closed; kept briefly so source chains can be followed. */
  closedAt?: number;
}

export interface Suppression {
  /** Ignore automatic activations in this window until `until`, except for `allowTabId`. */
  until: number;
  allowTabId: number;
}

export interface TabState {
  meta: Record<string, TabMeta>;
  /** Activation history per window, oldest first, one entry per tab. */
  history: Record<string, Activation[]>;
  suppress: Record<string, Suppression>;
}

const KEY = 'tabState';
const HISTORY_LIMIT = 100;
const CLOSED_META_TTL = 60 * 60 * 1000;

const emptyState = (): TabState => ({ meta: {}, history: {}, suppress: {} });

async function load(): Promise<TabState> {
  const stored = await chrome.storage.local.get(KEY);
  const value = stored[KEY] as Partial<TabState> | undefined;
  return { ...emptyState(), ...value };
}

function prune(state: TabState): void {
  const now = Date.now();
  for (const [id, meta] of Object.entries(state.meta)) {
    if (meta.closedAt && now - meta.closedAt > CLOSED_META_TTL) {
      Reflect.deleteProperty(state.meta, id);
    }
  }
  for (const [windowId, list] of Object.entries(state.history)) {
    if (list.length === 0) Reflect.deleteProperty(state.history, windowId);
    else if (list.length > HISTORY_LIMIT) state.history[windowId] = list.slice(-HISTORY_LIMIT);
  }
  for (const [windowId, s] of Object.entries(state.suppress)) {
    if (s.until < now) Reflect.deleteProperty(state.suppress, windowId);
  }
}

let queue: Promise<unknown> = Promise.resolve();

export function withTabState<T>(task: (state: TabState) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const state = await load();
    const result = await task(state);
    prune(state);
    await chrome.storage.local.set({ [KEY]: state });
    return result;
  });
  queue = run.catch((error: unknown) => console.error('[Brave+] tab state', error));
  return run;
}

export async function resetTabState(): Promise<void> {
  await withTabState((state) => {
    state.meta = {};
    state.history = {};
    state.suppress = {};
  });
}
