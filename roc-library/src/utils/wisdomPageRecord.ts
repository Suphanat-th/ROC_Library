import { createClient } from "@supabase/supabase-js";
import { listBoardRows, setBoardRowDone } from "@/utils/devBoardRecord";
import type { BoardStatus } from "@/utils/devBoard";
import { MIN_KEY_LENGTH, SAME_AT, cleanText, closest, textKey } from "@/utils/wisdomText";

/** The Wisdom page table: every sentence players have pasted into the Wisdom quiz tool. Server-side only. */
const TABLE = "wisdom_pages";
/** The longest sentence kept; a longer paste is not a Wisdom page. */
export const WISDOM_TEXT_MAX = 400;

function client() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export const wisdomConfigured = () => client() !== null;

export interface WisdomPage {
  id: number;
  text: string;
  seen: number;
}

export interface WisdomPageRow extends WisdomPage {
  createdAt: string;
  lastSeenAt: string;
  hiddenAt: string | null;
}

/** The shown pages, most seen first. */
export async function listWisdomPages(): Promise<WisdomPage[] | null> {
  const db = client();
  if (!db) return null;
  const { data, error } = await db
    .from(TABLE)
    .select("id, text, seen")
    .is("hidden_at", null)
    .order("seen", { ascending: false })
    .order("id", { ascending: true })
    .limit(2000);
  if (error) return null;
  return (data ?? []) as WisdomPage[];
}

/** Checks a sent sentence: its text cleaned, or why it is not kept. */
export function checkWisdomText(body: Record<string, unknown>): { ok: true; text: string; key: string } | { ok: false; message: string } {
  const text = typeof body.text === "string" ? cleanText(body.text) : "";
  if (text.length > WISDOM_TEXT_MAX) return { ok: false, message: "ข้อความยาวเกินไป" };
  const key = textKey(text);
  if (key.length < MIN_KEY_LENGTH) return { ok: false, message: "ข้อความสั้นเกินไป" };
  return { ok: true, text, key };
}

/** Saves one sentence: a reading of a known one (hidden ones too) only counts it again. Returns whether it was new,
    or null when it could not be saved. */
export async function saveWisdomPage(text: string, key: string): Promise<{ added: boolean } | null> {
  const db = client();
  if (!db) return null;
  const { data, error } = await db.from(TABLE).select("id, key, seen").limit(5000);
  if (error) return null;
  const rows = (data ?? []) as { id: number; key: string; seen: number }[];
  const near = closest(key, rows.map((r) => r.key));
  if (near.index >= 0 && near.score >= SAME_AT) {
    const row = rows[near.index];
    const { error: e } = await db
      .from(TABLE)
      .update({ seen: row.seen + 1, last_seen_at: new Date().toISOString() })
      .eq("id", row.id);
    return e ? null : { added: false };
  }
  const { error: e } = await db.from(TABLE).insert({ text, key });
  // another player saved the same sentence a moment ago
  if (e?.code === "23505") return { added: false };
  return e ? null : { added: true };
}

const toRow = (r: Record<string, unknown>): WisdomPageRow => ({
  id: r.id as number,
  text: r.text as string,
  seen: r.seen as number,
  createdAt: r.created_at as string,
  lastSeenAt: r.last_seen_at as string,
  hiddenAt: (r.hidden_at as string | null) ?? null,
});

/** One page of sentences for the dev board, newest first. "done" = hidden. */
export const listWisdomRows = (status: BoardStatus, page: number) => listBoardRows(TABLE, "hidden_at", status, page, toRow);

/** Hides a bad reading, or shows it again. Dev board only. */
export const setWisdomHidden = (id: number, hidden: boolean) => setBoardRowDone(TABLE, "hidden_at", id, hidden);
