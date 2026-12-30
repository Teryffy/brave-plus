/**
 * User spelling dictionary. Kept in `chrome.storage.local` because the word list
 * can easily outgrow the 8 KB per-item quota of `chrome.storage.sync`.
 */
const STORAGE_KEY = 'userDictionary';
const MAX_WORDS = 5000;

const normalize = (word: string) => word.trim().toLocaleLowerCase();

export async function getDictionary(): Promise<string[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const words = stored[STORAGE_KEY];
  return Array.isArray(words) ? words.filter((w): w is string => typeof w === 'string') : [];
}

async function save(words: string[]): Promise<string[]> {
  const unique = [...new Set(words.map(normalize).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
  const trimmed = unique.slice(-MAX_WORDS);
  await chrome.storage.local.set({ [STORAGE_KEY]: trimmed });
  return trimmed;
}

export async function addWord(word: string): Promise<string[]> {
  return save([...(await getDictionary()), word]);
}

export async function removeWord(word: string): Promise<string[]> {
  const target = normalize(word);
  return save((await getDictionary()).filter((w) => w !== target));
}

export async function clearDictionary(): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: [] });
}

export function watchDictionary(callback: (words: string[]) => void): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== 'local' || !(STORAGE_KEY in changes)) return;
    const value = changes[STORAGE_KEY]?.newValue;
    callback(Array.isArray(value) ? (value as string[]) : []);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export const isInDictionary = (words: ReadonlySet<string>, word: string) =>
  words.has(normalize(word));
