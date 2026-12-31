/** Comparing Wisdom pages (see GLOSSARY) read by OCR. Shared by the page (judging within a Quiz try) and the
    server (one row per sentence), so it has no browser or server imports. */

/** Lines that are the dialog's own buttons or the NPC's name, not part of the sentence. */
const CHROME_LINE = /^\s*(\[[^\]]*\]|next|close|ok|cancel|ถัดไป|ปิด)\s*$/i;

/** What OCR reads unreliably on the game's font: tone marks, the silent mark, spaces and punctuation. Letters it
    confuses most (ด/ต, บ/ป, ฎ/ฏ/ฐ) are folded together. */
const DROP = /[\u0E47-\u0E4E\s.,!?'"“”‘’`:;()[\]{}\-_~…|/\\*+=<>]/g;
const FOLD: Record<string, string> = { ต: "ด", ป: "บ", ฏ: "ฎ", ฐ: "ฎ", ฃ: "ข", ฅ: "ค", ซ: "ช", ฆ: "ม", ศ: "ส", ษ: "ส" };

/** The sentence as shown: chrome lines dropped, lines joined with one space. */
export function cleanText(raw: string) {
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !CHROME_LINE.test(l))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The key two readings of one sentence share, as near as OCR allows. */
export function textKey(text: string) {
  return cleanText(text)
    .toLowerCase()
    .replace(DROP, "")
    .replace(/[ตปฏฐฃฅซฆศษ]/g, (c) => FOLD[c] ?? c)
    .replace(/0/g, "o")
    .replace(/[1l|]/g, "i");
}

/** 0 to 1: how alike two keys are (1 less the edit distance over the longer length). */
export function similarity(a: string, b: string) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}

/** At or above: the same sentence. Below UNSURE_BELOW: a new one. Between: the player decides. */
export const SAME_AT = 0.92;
export const UNSURE_BELOW = 0.8;
/** A key shorter than this is too little to judge or to save (a stray button, an empty crop). */
export const MIN_KEY_LENGTH = 6;

export type Verdict = "new" | "repeat" | "unsure";

/** The closest of the earlier keys and how alike it is. */
export function closest(key: string, earlier: string[]): { index: number; score: number } {
  let best = { index: -1, score: 0 };
  earlier.forEach((other, index) => {
    const score = similarity(key, other);
    if (score > best.score) best = { index, score };
  });
  return best;
}

export const verdictOf = (score: number): Verdict =>
  score >= SAME_AT ? "repeat" : score < UNSURE_BELOW ? "new" : "unsure";
