import type { Page } from 'tesseract.js';

export interface ScoredOcrResult {
  text: string;
  score: number;
  avgConfidence: number;
  wordCount: number;
}

const HAS_ALNUM = /[\p{L}\p{N}]/u;
const HAS_LATIN = /[A-Za-z]/;
const HAS_CYRILLIC = /[А-Яа-яЁё]/;
const ALPHA_ONLY = /[\p{L}\p{N}]/gu;

function isMixedScriptNoise(word: string): boolean {
  return HAS_LATIN.test(word) && HAS_CYRILLIC.test(word);
}

function cleanToken(raw: string): string {
  return raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%$€₽!?.,:()\-+/'"]+$/gu, '').trim();
}

/**
 * Extracts high-signal lines from Tesseract `blocks`, filtering out photo-texture
 * hallucinations (low confidence, stray single-character specks, mixed-script soup).
 */
export function extractCleanOcrResult(page: Page): ScoredOcrResult {
  const blocks = page.blocks ?? [];
  if (blocks.length === 0) {
    const raw = page.text.trim();
    const alnumCount = raw.match(ALPHA_ONLY)?.length ?? 0;
    const conf = page.confidence || 0;
    if (!raw || conf < 45 || alnumCount < 2) {
      return { text: '', score: 0, avgConfidence: 0, wordCount: 0 };
    }
    return {
      text: raw,
      score: alnumCount * (conf / 100),
      avgConfidence: conf,
      wordCount: raw.split(/\s+/).length,
    };
  }

  const keptLines: string[] = [];
  let totalScore = 0;
  let totalConf = 0;
  let totalWords = 0;

  for (const block of blocks) {
    for (const para of block.paragraphs) {
      for (const line of para.lines) {
        const candidates: { text: string; conf: number; alnum: number }[] = [];

        for (const word of line.words) {
          const text = cleanToken(word.text);
          if (!text || !HAS_ALNUM.test(text)) continue;

          const alnum = text.match(ALPHA_ONLY)?.length ?? 0;
          const conf = word.confidence;

          // Mixed Latin+Cyrillic inside a single word is almost always OCR photo noise.
          if (isMixedScriptNoise(text) && conf < 82) continue;

          // Mostly symbols (e.g. "I=:", "[°)", "gEESYSRq|") with low confidence
          const symbolRatio = (text.length - alnum) / Math.max(1, text.length);
          if (symbolRatio > 0.45 && conf < 78) continue;

          if (alnum === 1) {
            if (conf < 86) continue;
          } else if (alnum === 2) {
            if (conf < 60) continue;
          } else if (conf < 48) {
            continue;
          }

          candidates.push({ text, conf, alnum });
        }

        // Drop isolated single-character lines (e.g. stray keycaps/icons) unless ultra-confident
        if (candidates.length === 1 && candidates[0]!.alnum <= 1 && candidates[0]!.conf < 94) {
          continue;
        }
        if (candidates.length === 0) continue;

        keptLines.push(candidates.map((c) => c.text).join(' '));
        for (const c of candidates) {
          totalWords += 1;
          totalConf += c.conf;
          // Reward longer real tokens with high confidence
          totalScore += Math.min(c.alnum, 14) * (c.conf / 100) * (c.conf >= 75 ? 1.25 : 0.85);
        }
      }
    }
  }

  return {
    text: keptLines.join('\n').trim(),
    score: totalScore,
    avgConfidence: totalWords > 0 ? totalConf / totalWords : 0,
    wordCount: totalWords,
  };
}
