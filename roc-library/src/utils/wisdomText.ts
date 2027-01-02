/** Comparing Wisdom pages (see GLOSSARY) read by OCR. Shared by the page (judging within a Quiz try) and the
    server (one row per sentence), so it has no browser or server imports. */

/** Lines that are the dialog's own buttons or the NPC's name, not part of the sentence. */
const CHROME_LINE = /^\s*(\[[^\]]*\]|next|close|ok|cancel|ถัดไป|ปิด)\s*$/i;

/** What the key keeps: Thai letters and vowels, Latin letters and digits. Tone marks, the silent mark, spaces,
    punctuation and stray symbols OCR makes of the game's font (α, •) are dropped. Letters it confuses most
    (ด/ต, บ/ป, ฎ/ฏ/ฐ, ำ/่า) are folded together. */
const KEEP = /[\u0E01-\u0E3A\u0E40-\u0E46a-z0-9]/;
const FOLD: Record<string, string> = { ต: "ด", ป: "บ", ฏ: "ฎ", ฐ: "ฎ", ฃ: "ข", ฅ: "ค", ซ: "ช", ฆ: "ม", ศ: "ส", ษ: "ส", ำ: "า", "0": "o", "1": "i", l: "i" };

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
  const low = c.toLowerCase();
  return KEEP.test(low) ? (FOLD[low] ?? low) : "";
};

const baseKey = (text: string) => [...text].map(keyChar).join("");

/** The words every Wisdom Book page starts with, and the question it ends with; only the prophecy between them
    tells one page from another. */
export const PROPHECY_LEAD = "คำพยากรณ์ของเจ้าคือ";
export const PROPHECY_ASK = "ต้องการที่อ่านมันหรือไม่";
/** Marks a key made from the prophecy alone. */
const PROPHECY_MARK = "#";

/** The text's key letters, each with where it stands in the text. */
function lettersOf(text: string) {
  const chars: string[] = [];
  const at: number[] = [];
  let i = 0;
  for (const c of text) {
    for (const kc of keyChar(c)) {
      chars.push(kc);
      at.push(i);
    }
    i += c.length;
  }
  return { chars, at };
}

/** Where a pattern ends in the letters with the fewest edits, anywhere in them (Sellers), if it is near enough: at
    most 30% of its letters wrong. */
function findNear(pattern: string, chars: string[]): number {
  let prev = new Array<number>(chars.length + 1).fill(0);
  for (let r = 1; r <= pattern.length; r++) {
    const row = [r];
    for (let j = 1; j <= chars.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (pattern[r - 1] === chars[j - 1] ? 0 : 1));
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
  return best <= Math.floor(pattern.length * 0.3) ? end : -1;
}

const LEAD_KEY = baseKey(PROPHECY_LEAD);
/** the question, backwards: found from the end, so where it starts is known */
const ASK_BACK = [...baseKey(PROPHECY_ASK)].reverse().join("");

/** The prophecy: what follows "คำพยากรณ์ของเจ้าคือ" and comes before "ต้องการที่อ่านมันหรือไม่", both found even
    when OCR misreads a few of their letters (words before the lead are left out); null when the sentence has no
    lead. Stray marks OCR leaves at its end ("- α , 4 .") are cut too. */
export function prophecyOf(raw: string): string | null {
  const text = cleanText(raw);
  const { chars, at } = lettersOf(text);
  const leadEnd = findNear(LEAD_KEY, chars);
  if (leadEnd < 0) return null;
  let rest = text.slice(leadEnd < chars.length ? at[leadEnd] : text.length);
  const tail = lettersOf(rest);
  const askBack = findNear(ASK_BACK, [...tail.chars].reverse());
  if (askBack > 0) rest = rest.slice(0, tail.at[tail.chars.length - askBack]);
  return rest
    .replace(/^[\s\u0E47-\u0E4E:：\-–—"“”']+/, "")
    .replace(/(\s+[^\u0E00-\u0E7F\s]{1,2})+\s*$/, "")
    .replace(/[\s\-–—.,:;]+$/, "")
    .trim();
}

/** The words of the Rune exception (see GLOSSARY): a page about the ancient rune city, right after four pages
    answered "อ่าน", is answered "..." whatever the usual rule says, because of a bug in the game. */
export const RUNE_WORD = "เมืองรูนโบราณ";
/** its words, each allowed one misread letter of its own */
const RUNE_PARTS = ["เมือง", "รูน", "โบราณ"].map(baseKey);

/** Edits (insert, delete, change one letter) that turn one key into the other. */
function edits(a: string[], b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/** Whether the letters just before `end` end with the parts up to `part` (each within one edit), read backwards. */
function partsEndAt(chars: string[], end: number, part: number): boolean {
  if (part < 0) return true;
  const word = RUNE_PARTS[part];
  for (let len = Math.max(1, word.length - 1); len <= word.length + 1 && len <= end; len++) {
    if (edits(chars.slice(end - len, end), word) <= 1 && partsEndAt(chars, end - len, part - 1)) return true;
  }
  return false;
}

/** Whether a page is about the ancient rune city (the Rune exception): "เมืองรูนโบราณ" in its prophecy (or the whole
    sentence when it has no lead), each of its three words found with at most one letter misread, so "เมืองธูนโบราฌ"
    counts while another ancient place ("เมืองโบราณ", "วิหารโบราณ") does not. */
export function mentionsRune(raw: string) {
  const { chars } = lettersOf(prophecyOf(raw) ?? cleanText(raw));
  for (let end = chars.length; end > 0; end--) if (partsEndAt(chars, end, RUNE_PARTS.length - 1)) return true;
  return false;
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

/** At or above: the same sentence, when collecting and saving (one row per sentence). */
export const SAME_AT = 0.92;
/** Answering in the game: a wrong answer costs a Darkness Essence, so the tool answers by itself only when it is
    sure (REPEAT_AT or more is "...", under UNSURE_BELOW is "อ่าน") and asks the player in the wide band between. */
export const REPEAT_AT = 0.95;
export const UNSURE_BELOW = 0.6;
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

/** A prophecy this many letters long or more is a sentence, judged by share. */
const LONG_PROPHECY = 12;

/** Whether a key repeats the closest earlier one. A short prophecy goes by letters rather than by share: the same
    letters repeat, one or two letters off (in three or more) is the player's call, more is new. */
export function verdictOf(key: string, other: string, score: number): Verdict {
  if (isProphecyKey(key) && isProphecyKey(other)) {
    const letters = Math.max(key.length, other.length) - PROPHECY_MARK.length;
    // a sentence-long prophecy is judged by share, like any sentence
    if (letters >= LONG_PROPHECY) return byShare(score);
    const edits = Math.round((1 - score) * Math.max(key.length, other.length));
    return edits === 0 ? "repeat" : edits <= 2 && letters >= 3 ? "unsure" : "new";
  }
  return byShare(score);
}

const byShare = (score: number): Verdict => (score >= REPEAT_AT ? "repeat" : score < UNSURE_BELOW ? "new" : "unsure");

/** Two readings split into letters as shown (a Thai letter with its marks is one), each marked where it differs
    from the other: the parts the key keeps are lined up (longest common run), and those left over are the
    differences. Spaces and punctuation are never marked. */
export function differences(a: string, b: string): [Array<{ text: string; differs: boolean }>, Array<{ text: string; differs: boolean }>] {
  const split = (t: string) => [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(t)].map((s) => s.segment);
  const ca = split(a);
  const cb = split(b);
  const ka = ca.map(baseKey);
  const kb = cb.map(baseKey);
  // longest common subsequence over the letters the key keeps
  const n = ca.length;
  const m = cb.length;
  const len = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      len[i][j] = ka[i] && ka[i] === kb[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    }
  }
  const da = ka.map((k) => k !== "");
  const db = kb.map((k) => k !== "");
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (ka[i] && ka[i] === kb[j]) {
      da[i++] = false;
      db[j++] = false;
    } else if (len[i + 1][j] >= len[i][j + 1]) i++;
    else j++;
  }
  return [ca.map((text, i) => ({ text, differs: da[i] })), cb.map((text, j) => ({ text, differs: db[j] }))];
}
