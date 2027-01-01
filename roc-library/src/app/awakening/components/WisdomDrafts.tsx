"use client";

import { useState } from "react";
import { Check, Loader2, Pencil, Save, Trash2 } from "lucide-react";
import { SAME_AT, usableKey, cleanText, closest, prophecyOf, textKey } from "@/utils/wisdomText";

/** A page's words with the lead every page shares dimmed, so the prophecy that tells it apart stands out. */
function Reading({ text }: { text: string }) {
  const prophecy = prophecyOf(text);
  if (prophecy === null) return <>{text}</>;
  const at = text.lastIndexOf(prophecy);
  const before = at > 0 ? text.slice(0, at) : "คำพยากรณ์ของเจ้าคือ ";
  return (
    <>
      <span className="opacity-60">{before}</span>
      <strong className="font-black">{prophecy || "?"}</strong>
    </>
  );
}

/** A Wisdom page pasted but not saved yet: the player checks its reading, corrects it or leaves it out, then saves. */
export interface Draft {
  id: number;
  text: string;
  key: string;
  /** the reader's confidence (0-100): a doubtful reading starts left out */
  confidence: number;
  include: boolean;
}

/** Below this confidence a reading starts left out of the save (the player may still tick it after checking it). */
export const SURE_CONFIDENCE = 55;

/** Adds a pasted page unless one alike (92% or more) is collected already: the list never holds the same page twice. */
export function withDraft(list: Draft[], text: string, key: string, confidence: number): Draft[] {
  if (closest(key, list.map((d) => d.key)).score >= SAME_AT) return list;
  return [...list, { id: Date.now() + Math.random(), text, key, confidence, include: confidence >= SURE_CONFIDENCE }];
}

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; added: number; counted: number }
  | { kind: "error"; message: string };

/** The pages collected so far (across Quiz tries) waiting to be saved to the shared list, each marked new or already
    gathered against that list, with one button that saves the ticked ones. */
export default function WisdomDrafts({
  drafts,
  knownKeys,
  state,
  onChange,
  onSave,
}: {
  drafts: Draft[];
  /** keys of the sentences already gathered, or null while the list is not loaded */
  knownKeys: string[] | null;
  state: SaveState;
  onChange: (drafts: Draft[]) => void;
  onSave: () => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const [draftText, setDraftText] = useState("");

  const isKnown = (d: Draft) => knownKeys !== null && closest(d.key, knownKeys).score >= SAME_AT;
  const ticked = drafts.filter((d) => d.include);
  const fresh = ticked.filter((d) => !isKnown(d)).length;
  const saving = state.kind === "saving";

  const update = (id: number, change: Partial<Draft>) =>
    onChange(drafts.map((d) => (d.id === id ? { ...d, ...change } : d)));

  const finishEdit = (d: Draft) => {
    const text = cleanText(draftText);
    const key = textKey(text);
    // a correction that leaves too little to compare is left out rather than saved
    update(d.id, { text, key, include: usableKey(key) && d.include, confidence: 100 });
    setEditing(null);
  };

  if (drafts.length === 0) {
    if (state.kind === "saved") {
      return (
        <p className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 px-3 py-2.5 text-sm text-base-content" role="status">
          <Check aria-hidden className="h-4 w-4 shrink-0 text-success" />
          บันทึกแล้ว: ประโยคใหม่ {state.added} · มีในคลังอยู่แล้ว (นับเพิ่ม) {state.counted}
        </p>
      );
    }
    return null;
  }

  return (
    <section className="space-y-2" aria-label="คำถามที่รวบรวมไว้ ยังไม่บันทึก">
      <p className="text-xs text-base-content/70">
        ข้อความที่อ่านได้จะเก็บไว้ที่นี่ข้ามรอบ · ตรวจก่อน แก้ได้ ติ๊กออกถ้าอ่านผิด แล้วกดบันทึก · ประโยคซ้ำรวมให้แล้ว
      </p>

      <ul className="divide-y divide-base-300 overflow-hidden rounded-lg border border-base-300">
        {drafts.map((d) => {
          const known = isKnown(d);
          const doubtful = d.confidence < SURE_CONFIDENCE;
          return (
            <li key={d.id} className="flex items-start gap-3 px-3 py-2.5">
              <input
                type="checkbox"
                className="checkbox checkbox-sm mt-0.5"
                checked={d.include}
                disabled={saving || !usableKey(d.key)}
                aria-label={`บันทึกประโยค ${d.text}`}
                onChange={(e) => update(d.id, { include: e.target.checked })}
              />
              <div className="min-w-0 flex-1">
                {editing === d.id ? (
                  <textarea
                    className="textarea textarea-bordered textarea-sm w-full"
                    rows={2}
                    autoFocus
                    value={draftText}
                    aria-label="แก้ข้อความ"
                    onChange={(e) => setDraftText(e.target.value)}
                    onBlur={() => finishEdit(d)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        finishEdit(d);
                      } else if (e.key === "Escape") setEditing(null);
                    }}
                  />
                ) : (
                  <p className={`wrap-break-word text-sm ${d.include ? "text-base-content" : "text-base-content/50 line-through"}`}>
                    <Reading text={d.text} />
                  </p>
                )}
                <p className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-bold">
                  {knownKeys === null ? null : known ? (
                    <span className="rounded bg-base-200 px-1.5 py-0.5 text-base-content/70">มีในคลังแล้ว · จะนับเพิ่ม</span>
                  ) : (
                    <span className="rounded bg-(--stone-soft) px-1.5 py-0.5 text-(--stone-ink)">ประโยคใหม่</span>
                  )}
                  {doubtful && <span className="rounded bg-warning/20 px-1.5 py-0.5 text-base-content">อ่านไม่ค่อยชัด ตรวจก่อน</span>}
                </p>
              </div>
              <div className="flex shrink-0 gap-0.5">
                <button
                  type="button"
                  className="btn btn-ghost btn-xs h-8 min-h-8 w-8 p-0"
                  disabled={saving}
                  aria-label="แก้ข้อความ"
                  title="แก้ข้อความ"
                  onClick={() => {
                    setDraftText(d.text);
                    setEditing(d.id);
                  }}
                >
                  <Pencil aria-hidden className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs h-8 min-h-8 w-8 p-0"
                  disabled={saving}
                  aria-label="ลบออกจากรายการ"
                  title="ลบออกจากรายการ"
                  onClick={() => onChange(drafts.filter((x) => x.id !== d.id))}
                >
                  <Trash2 aria-hidden className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn min-h-11 gap-2 border-0 bg-(--stone) text-(--stone-on) hover:bg-(--stone) hover:brightness-105"
          disabled={saving || ticked.length === 0 || editing !== null}
          onClick={onSave}
        >
          {saving ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Save aria-hidden className="h-4 w-4" />}
          บันทึกคำถามรอบนี้ ({ticked.length})
        </button>
        <p className="text-xs text-base-content/70">
          {knownKeys === null
            ? "ยังโหลดคลังไม่ได้ ระบบจะเช็กประโยคซ้ำให้ตอนบันทึก"
            : `ใหม่ ${fresh} · มีในคลังแล้ว ${ticked.length - fresh} (ไม่เพิ่มซ้ำ แค่นับว่าเจออีกครั้ง)`}
        </p>
        {state.kind === "error" && (
          <p className="w-full text-sm text-error" role="alert">
            {state.message} รายการยังอยู่ กดบันทึกใหม่ได้
          </p>
        )}
      </div>
    </section>
  );
}
