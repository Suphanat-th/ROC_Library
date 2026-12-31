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

/** One character as the key keeps it, or "" when the key drops it. */
const keyChar = (c: string) => {
  const low = c.toLowerCase().replace(DROP, "");
  if (!low) return "";
  return (FOLD[low] ?? low).replace(/0/g, "o").replace(/[1l|]/g, "i");
};

const baseKey = (text: string) => [...text].map(keyChar).join("");

/** The words every Wisdom Book page starts with; only what follows them tells one page from another. */
export const PROPHECY_LEAD = "คำพยากรณ์ของเจ้าคือ";
const LEAD_KEY = baseKey(PROPHECY_LEAD);
/** How many letters of the lead OCR may get wrong and still be taken for it. */
const LEAD_SLACK = Math.floor(LEAD_KEY.length * 0.3);
/** Marks a key made from the prophecy alone. */
const PROPHECY_MARK = "#";

/** The prophecy: what follows "คำพยากรณ์ของเจ้าคือ", found even when OCR misreads a few of its letters; null when
    the sentence does not have it. */
export function prophecyOf(raw: string): string | null {
  const text = cleanText(raw);
  // the key's letters, each with where it stands in the text
  const chars: string[] = [];
  const at: number[] = [];
  let i = 0;
  for (const c of text) {
    const k = keyChar(c);
    for (const kc of k) {
      chars.push(kc);
      at.push(i);
    }
    i += c.length;
  }
  // the lead anywhere in the text, fewest edits (Sellers): row j = edits for the lead's first i letters ending at j
  const m = LEAD_KEY.length;
  let prev = new Array<number>(chars.length + 1).fill(0);
  for (let r = 1; r <= m; r++) {
    const row = [r];
    for (let j = 1; j <= chars.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (LEAD_KEY[r - 1] === chars[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  let end = -1;
  let best = Infinity;
  prev.forEach((d, j) => {
    if (j > 0 && d < best) {
      best = d;
      end = j;
    }
  });
  if (end < 0 || best > LEAD_SLACK) return null;
  // cut after the last letter of the lead, and after any marks that still belong to it
  const from = end < chars.length ? at[end] : text.length;
  return text
    .slice(from)
    .replace(/^[\s\u0E47-\u0E4E:：\-–—"“”']+/, "")
    .trim();
}

/** The key two readings of one sentence share, as near as OCR allows. A Wisdom Book page is keyed by its prophecy
    alone, since the lead is the same on every page and would make different prophecies look alike. */
export function textKey(text: string) {
  const prophecy = prophecyOf(text);
  return prophecy !== null ? PROPHECY_MARK + baseKey(prophecy) : baseKey(cleanText(text));
}

const isProphecyKey = (key: string) => key.startsWith(PROPHECY_MARK);

/** Enough of a key to judge or to save: any prophecy at all, or a sentence of a few letters. */
export const usableKey = (key: string) =>
  isProphecyKey(key) ? key.length > PROPHECY_MARK.length : key.length >= MIN_KEY_LENGTH;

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

/** Whether a key repeats the closest earlier one. Prophecies are short, so they go by letters rather than by
    share: the same letters repeat, one letter off (in three or more) is the player's call, more is new. */
export function verdictOf(key: string, other: string, score: number): Verdict {
  if (isProphecyKey(key) && isProphecyKey(other)) {
    const edits = Math.round((1 - score) * Math.max(key.length, other.length));
    const letters = Math.max(key.length, other.length) - PROPHECY_MARK.length;
    return edits === 0 ? "repeat" : edits === 1 && letters >= 3 ? "unsure" : "new";
  }
  return score >= SAME_AT ? "repeat" : score < UNSURE_BELOW ? "new" : "unsure";
}
