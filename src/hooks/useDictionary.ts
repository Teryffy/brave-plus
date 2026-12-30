import { useCallback, useEffect, useState } from 'react';
import {
  addWord,
  clearDictionary,
  getDictionary,
  removeWord,
  watchDictionary,
} from '@/storage/dictionary';

export interface UseDictionaryResult {
  words: string[];
  add: (word: string) => Promise<void>;
  remove: (word: string) => Promise<void>;
  clear: () => Promise<void>;
}

export function useDictionary(): UseDictionaryResult {
  const [words, setWords] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const initial = await getDictionary();
      if (active) setWords(initial);
    })();
    const unwatch = watchDictionary(setWords);
    return () => {
      active = false;
      unwatch();
    };
  }, []);

  const add = useCallback(async (word: string) => {
    const trimmed = word.trim();
    if (!trimmed) return;
    setWords(await addWord(trimmed));
  }, []);

  const remove = useCallback(async (word: string) => {
    setWords(await removeWord(word));
  }, []);

  const clear = useCallback(async () => {
    await clearDictionary();
    setWords([]);
  }, []);

  return { words, add, remove, clear };
}
