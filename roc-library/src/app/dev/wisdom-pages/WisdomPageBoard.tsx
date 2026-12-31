"use client";
import { BookOpen, EyeOff, Undo2 } from "lucide-react";
import NoteBoard from "@/components/dev/NoteBoard";
import type { WisdomPageRow } from "@/utils/wisdomPageRecord";
import { thaiDateTime } from "@/utils/mvpRespawn";

/** The dev's board of Wisdom pages players pasted: hide a bad OCR reading so the page no longer lists it. */
export default function WisdomPageBoard() {
  return (
    <NoteBoard<WisdomPageRow>
      endpoint="/api/dev/wisdom-pages"
      here="/dev/wisdom-pages"
      title="คำถาม Wisdom quiz"
      icon={<BookOpen aria-hidden className="h-7 w-7 text-primary" />}
      description="ประโยคที่ผู้เล่นวางภาพในหน้า Awakening quest ซ่อนข้อความที่ OCR อ่านผิดหรือไม่ใช่คำถาม เปิดได้เฉพาะเครื่องนี้ตอนรัน dev"
      labels={{ open: "แสดงอยู่", done: "ซ่อนแล้ว" }}
      empty={{ open: "ไม่มีประโยคที่แสดงอยู่", done: "ยังไม่มีประโยคที่ซ่อน", all: "ยังไม่มีใครวางภาพคำถามเข้ามา" }}
      setupHint="ถ้ายังไม่ได้สร้างตาราง ให้รัน supabase/wisdom_pages.sql ใน Supabase ก่อน"
      renderNote={(row, { busy, onMark }) => {
        const hidden = row.hiddenAt !== null;
        return (
          <article
            className={`flex h-full flex-col gap-3 rounded-xl border p-4 shadow-sm ${
              hidden ? "border-base-300 bg-base-200" : "border-primary/40 bg-primary/10"
            }`}
          >
            <p className="whitespace-pre-wrap break-words rounded-lg bg-base-100 p-3 text-base-content">{row.text}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-base-content/10 pt-3">
              <p className="min-w-0 flex-1 text-xs text-base-content/70">
                เห็น {row.seen} ครั้ง · ครั้งแรก {thaiDateTime(row.createdAt)}
                <span className="block">ล่าสุด {thaiDateTime(row.lastSeenAt)}</span>
              </p>
              {hidden ? (
                <button type="button" className="btn btn-ghost btn-sm min-h-10 gap-1" disabled={busy} onClick={() => onMark(false)}>
                  <Undo2 aria-hidden className="h-4 w-4" /> แสดงอีกครั้ง
                </button>
              ) : (
                <button type="button" className="btn btn-warning btn-sm min-h-10 gap-1" disabled={busy} onClick={() => onMark(true)}>
                  <EyeOff aria-hidden className="h-4 w-4" /> ซ่อน
                </button>
              )}
            </div>
          </article>
        );
      }}
    />
  );
}
