/**
 * Converts text typed with the wrong keyboard layout (ЙЦУКЕН ⇄ QWERTY).
 *   "пщщпду" → "google",  "ghbdtn" → "привет"
 */
const EN = '`qwertyuiop[]asdfghjkl;\'zxcvbnm,./~QWERTYUIOP{}ASDFGHJKL:"ZXCVBNM<>?@#$^&';
const RU = 'ёйцукенгшщзхъфывапролджэячсмитьбю.ЁЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ,"№;:?';

const RU_TO_EN = new Map<string, string>();
const EN_TO_RU = new Map<string, string>();
for (let i = 0; i < EN.length; i++) {
  const en = EN[i]!;
  const ru = RU[i]!;
  if (!RU_TO_EN.has(ru)) RU_TO_EN.set(ru, en);
  if (!EN_TO_RU.has(en)) EN_TO_RU.set(en, ru);
}

const CYRILLIC = /[\u0400-\u04FF]/;
const LATIN = /[a-z]/i;

const convert = (text: string, table: Map<string, string>) =>
  Array.from(text, (ch) => table.get(ch) ?? ch).join('');

export const ruToEn = (text: string) => convert(text, RU_TO_EN);
export const enToRu = (text: string) => convert(text, EN_TO_RU);

export function hasCyrillic(text: string): boolean {
  return CYRILLIC.test(text);
}

/** Returns the text re-typed in the other layout, or `null` if not applicable. */
export function switchLayout(text: string): string | null {
  if (CYRILLIC.test(text)) return ruToEn(text);
  if (LATIN.test(text)) return enToRu(text);
  return null;
}
