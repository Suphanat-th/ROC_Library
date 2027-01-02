"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, BookOpen, ChevronDown, ClipboardPaste, ImagePlus, Loader2, RotateCcw, Save, Undo2 } from "lucide-react";
import { AWAKENING_WISDOM_DRAFTS_KEY, QUIZ_GAP_SECONDS, QUIZ_SECONDS, RUNE_AFTER_READS } from "@/data/awakening";
import { OCR_NAME, OCR_SIZE, prepareOcr, readPicture } from "@/utils/wisdomOcr";
import { cleanText, closest, differences, mentionsRune, prophecyOf, RUNE_WORD, textKey, usableKey, verdictOf, type Verdict } from "@/utils/wisdomText";
import WisdomDrafts, { withDraft, type Draft, type SaveState } from "./WisdomDrafts";

/** One Wisdom page of the current Quiz try, as it was judged. */
interface Entry {
  text: string;
  key: string;
  repeat: boolean;
  /** the earlier page (index in the try) it repeats, or the closest one */
  match: number;
  score: number;
  ms: number;
  /** a page about the ancient rune: "exception" when it came right after RUNE_AFTER_READS pages answered "อ่าน" (the
      Rune exception, answered "..." whatever the usual rule says), "elsewhere" when it did not (the usual rule) */
  rune?: "exception" | "elsewhere";
  /** what the usual rule said of a Rune exception page, shown beside the forced "..." */
  usual?: Verdict;
}

/** A reading too close to call: the player says which it is. */
type Pending = Omit<Entry, "repeat">;

interface KnownPage {
  id: number;
  text: string;
  seen: number;
}

type OcrState = "idle" | "loading" | "ready" | "error";

const API = "/api/wisdom-pages";

const post = (body: Record<string, unknown>) =>
  fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} วิ`;

/** Whether a key or a paste belongs to a field the player is typing in. A checkbox or button that merely kept the
    focus (a ticked draft, a pressed Reset) does not count, so Ctrl+V, R and Z still work after it. */
function isTyping(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (target.closest("textarea, select, [contenteditable='true']")) return true;
  const input = target.closest("input");
  return input !== null && !["checkbox", "radio", "button", "submit", "reset", "file", "range", "color"].includes(input.type);
}

/** The part of a page that is compared: its prophecy, or the whole sentence. */
const compared = (text: string) => prophecyOf(text) ?? text;

/** Two pages side by side, the letters where they differ underlined, so the player sees at once what to look at. */
function compareMarks(a: string, b: string) {
  const [ma, mb] = differences(compared(a), compared(b));
  const marked = (parts: typeof ma) =>
    parts.map((p, i) =>
      p.differs ? (
        <mark key={i} className="rounded-sm bg-error/20 text-base-content underline decoration-error decoration-2 underline-offset-[0.35em]">
          {p.text}
        </mark>
      ) : (
        <span key={i}>{p.text}</span>
      ),
    );
  const count = ma.filter((p) => p.differs).length + mb.filter((p) => p.differs).length;
  return { a: marked(ma), b: marked(mb), count };
}

/** The Wisdom quiz tool: paste a picture of the Wisdom Book's sentence, read it in the browser, and say whether it
    repeats one earlier in this Quiz try ("...") or is new ("อ่าน"). The judging never waits for the server. Each new
    sentence is also collected (once) for the shared list every player builds, and sent only when the player has
    checked the readings and pressed save. */
export default function WisdomQuiz({
  open,
  onPaste,
}: {
  /** whether its part is open: the reader starts loading then, so the first paste does not wait for it */
  open: boolean;
  /** a picture came in while the tool may be folded: the page opens its part */
  onPaste: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const verdictBox = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [ocr, setOcr] = useState<OcrState>("idle");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  const [known, setKnown] = useState<KnownPage[] | null>(null);
  const [knownError, setKnownError] = useState(false);
  /** said when a long gap made the page that just came the first of a new Quiz try */
  const [notice, setNotice] = useState("");
  const [dragging, setDragging] = useState(false);
  /** when the last picture came in: a page long after it starts a new Quiz try */
  const lastAt = useRef(0);
  /** the pages collected for the shared list, not saved yet (kept in this browser) */
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  /** the stored list has been read: only then is it written back, or the first (empty) render would wipe it */
  const [draftsLoaded, setDraftsLoaded] = useState(false);
  /** what the last Reset cleared, so a Reset pressed by mistake can be undone */
  const [cleared, setCleared] = useState<{ entries: Entry[]; pending: Pending | null } | null>(null);

  // The collected pages outlive a reload: read once after hydration, written back on every change
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AWAKENING_WISDOM_DRAFTS_KEY) ?? "[]");
      if (Array.isArray(saved)) setDrafts(saved.filter((d) => d && typeof d.text === "string" && typeof d.key === "string"));
    } catch {
      /* a broken or blocked store: start empty */
    }
    setDraftsLoaded(true);
  }, []);
  useEffect(() => {
    if (!draftsLoaded) return;
    try {
      if (drafts.length) localStorage.setItem(AWAKENING_WISDOM_DRAFTS_KEY, JSON.stringify(drafts));
      else localStorage.removeItem(AWAKENING_WISDOM_DRAFTS_KEY);
    } catch {
      /* private mode: the list lasts until the page is closed */
    }
  }, [drafts, draftsLoaded]);

  const last = entries.at(-1);

  const startOcr = () => {
    if (ocr === "loading" || ocr === "ready") return;
    setOcr("loading");
    prepareOcr().then(
      () => setOcr("ready"),
      () => setOcr("error"),
    );
  };

  // Load the reader once the part is opened
  useEffect(() => {
    if (!open) return;
    let alive = true;
    prepareOcr().then(
      () => alive && setOcr("ready"),
      () => alive && setOcr("error"),
    );
    return () => {
      alive = false;
    };
  }, [open]);
  const shownState: OcrState = open && ocr === "idle" ? "loading" : ocr;

  // Every answer is brought into sight, wherever the page was scrolled
  const answerCount = entries.length + (pending ? 1 : 0);
  useEffect(() => {
    const box = verdictBox.current;
    if (!box || answerCount === 0) return;
    const r = box.getBoundingClientRect();
    if (r.top < 72 || r.bottom > window.innerHeight) box.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [answerCount, problem]);

  // The shared list, read once
  useEffect(() => {
    let alive = true;
    post({ action: "list" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !Array.isArray(body.pages)) throw new Error();
        if (alive) setKnown(body.pages as KnownPage[]);
      })
      .catch(() => alive && setKnownError(true));
    return () => {
      alive = false;
    };
  }, []);

  const loadKnown = () =>
    post({ action: "list" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !Array.isArray(body.pages)) throw new Error();
        setKnown(body.pages as KnownPage[]);
        setKnownError(false);
      })
      .catch(() => setKnownError(true));

  /** Sends the ticked pages together; the server counts again any it gathered already and adds the rest. */
  const saveDrafts = async () => {
    const chosen = drafts.filter((d) => d.include && usableKey(d.key));
    if (!chosen.length) return;
    setSaveState({ kind: "saving" });
    try {
      const res = await post({ action: "saveMany", texts: chosen.map((d) => d.text) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) {
        setSaveState({ kind: "error", message: typeof body.message === "string" ? body.message : "บันทึกไม่สำเร็จ" });
        return;
      }
      const sent = new Set(chosen.map((d) => d.id));
      setDrafts((list) => list.filter((d) => !sent.has(d.id)));
      setSaveState({ kind: "saved", added: Number(body.added) || 0, counted: Number(body.counted) || 0 });
      void loadKnown();
    } catch {
      setSaveState({ kind: "error", message: "ส่งไม่ถึงเซิร์ฟเวอร์" });
    }
  };

  const add = (entry: Pending, repeat: boolean) => {
    setPending(null);
    setEntries((list) => [...list, { ...entry, repeat }]);
  };

  const judge = async (image: Blob) => {
    if (reading) return;
    onPaste();
    setProblem("");
    // the game's count of pages is not known: a long gap since the last picture means a new Quiz try
    const now = Date.now();
    const newTry = (entries.length > 0 || pending !== null) && now - lastAt.current > QUIZ_GAP_SECONDS * 1000;
    lastAt.current = now;
    if (newTry) {
      setCleared({ entries, pending });
      setEntries([]);
      setPending(null);
      setNotice(`เริ่มรอบใหม่ให้เอง เพราะไม่มีภาพใหม่เกิน ${QUIZ_GAP_SECONDS} วินาที`);
    } else {
      setNotice("");
      setCleared(null);
    }
    setReading(true);
    if (ocr !== "ready") startOcr();
    try {
      const result = await readPicture(image);
      setOcr("ready");
      const text = cleanText(result.text);
      const key = textKey(text);
      if (!usableKey(key)) {
        setProblem("อ่านข้อความไม่ออก ลองครอปเฉพาะกล่องข้อความของ Wisdom Book ให้ชัดขึ้น");
        return;
      }
      const earlier = newTry ? [] : entries;
      const near = closest(key, earlier.map((e) => e.key));
      const verdict = near.index >= 0 ? verdictOf(key, earlier[near.index].key, near.score) : "new";
      const reads = earlier.filter((e) => !e.repeat).length;
      const rune = mentionsRune(text) ? (reads === RUNE_AFTER_READS ? "exception" : "elsewhere") : undefined;
      const entry: Pending = { text, key, match: near.index, score: near.score, ms: result.ms, rune };
      // the Rune exception answers "..." at once: nothing to ask, though the page keeps its usual standing for the
      // pages after it (a close call counts as new)
      if (rune === "exception") setEntries([...earlier, { ...entry, usual: verdict, repeat: verdict === "repeat" }]);
      else if (verdict === "unsure") setPending(entry);
      else setEntries([...earlier, { ...entry, repeat: verdict === "repeat" }]);
      setDrafts((list) => withDraft(list, text, key, result.confidence));
      setSaveState((st) => (st.kind === "saved" ? { kind: "idle" } : st));
    } catch {
      setOcr("error");
      setProblem("อ่านภาพไม่สำเร็จ ลองใหม่อีกครั้ง หรือรีเฟรชหน้า");
    } finally {
      setReading(false);
    }
  };

  // Ctrl+V anywhere on the page, but not into a text field
  const judgeRef = useRef(judge);
  useEffect(() => {
    judgeRef.current = judge;
  });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target;
      if (isTyping(target)) return;
      const file = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"))?.getAsFile();
      if (!file) return;
      e.preventDefault();
      void judgeRef.current(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  // While a reading is too close to call: 1 = new, 2 = repeat
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "1") add(pending, false);
      else if (e.key === "2") add(pending, true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  /** Reset starts the try afresh at once (no question asked, the clock is short); what it cleared can be brought back. */
  const restart = () => {
    if (!entries.length && !pending) return;
    setCleared({ entries, pending });
    setEntries([]);
    setPending(null);
    setProblem("");
    setNotice("");
    lastAt.current = 0;
  };
  const restore = () => {
    if (!cleared) return;
    setEntries(cleared.entries);
    setPending(cleared.pending);
    setCleared(null);
  };
  const undo = () => {
    if (pending) setPending(null);
    else setEntries((list) => list.slice(0, -1));
  };

  // R = Reset, Z = take back the last page (not while typing in a field, nor with Ctrl/Alt held)
  const keysRef = useRef({ restart, undo, reading });
  useEffect(() => {
    keysRef.current = { restart, undo, reading };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target;
      if (isTyping(target)) return;
      const k = keysRef.current;
      if (k.reading) return;
      const key = e.key.toLowerCase();
      if (key === "r") k.restart();
      else if (key === "z") k.undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // the page being read counts as the next one
  const number = entries.length + (reading || pending !== null ? 1 : 0);

  const busy = reading || pending !== null;
  const repeats = entries.filter((e) => e.repeat).length;
  // a key that changes with every new answer, so the answer panel pops in each time
  const answerKey = `${entries.length}-${pending ? "p" : ""}-${reading ? "r" : ""}-${problem ? "x" : ""}`;

  return (
    <div ref={root} className="space-y-4">
      {/* the answer panel: what to press in the game, as large as the page allows; also where a picture can be dropped */}
      <div
        ref={verdictBox}
        className="scroll-my-24"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = [...e.dataTransfer.files].find((f) => f.type.startsWith("image/"));
          if (file) void judge(file);
        }}
      >
        <div key={answerKey} className="aw-answer-in">
          <AnswerPanel
            reading={reading}
            pending={pending}
            last={last}
            entries={entries}
            problem={problem}
            dragging={dragging}
            onDecide={add}
            onChoose={() => fileInput.current?.click()}
          />
        </div>
        {(notice || cleared) && (
          <div
            className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-(--stone-line) bg-(--stone-soft) px-3 py-2 text-sm text-base-content"
            role="status"
          >
            <RotateCcw aria-hidden className="h-4 w-4 shrink-0 text-(--stone-ink)" />
            <span className="mr-auto">{notice || "รีเซ็ตแล้ว เริ่มนับข้อ 1 ใหม่"}</span>
            {cleared && (
              <button type="button" className="btn btn-ghost btn-sm min-h-9 gap-1" onClick={restore}>
                <Undo2 aria-hidden className="h-4 w-4" /> เรียกคืน {cleared.entries.length} ข้อ
              </button>
            )}
          </div>
        )}
      </div>

      {/* the control deck: this try's count, and what can be done to it, in buttons large enough to hit in a hurry */}
      <div className={`grid grid-cols-[auto_1fr] items-stretch gap-2 sm:grid-cols-[auto_1fr_1fr_1fr] ${number === 0 ? "hidden" : ""}`}>
        <div
          className="row-span-2 flex min-w-20 flex-col items-center justify-center rounded-xl border border-base-300 bg-base-200 px-3 py-1.5 sm:row-span-1"
          aria-live="polite"
        >
          <span className="text-[11px] font-bold text-base-content/60">ข้อที่</span>
          <span className="text-3xl font-black leading-none tabular-nums text-base-content">{number || "-"}</span>
          <span className="mt-0.5 text-[11px] font-bold text-base-content/60">ซ้ำ {repeats}</span>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-error h-auto min-h-12 flex-nowrap whitespace-nowrap px-3 justify-center gap-2 text-base sm:order-3"
          onClick={restart}
          disabled={reading || (!pending && !entries.length)}
        >
          <RotateCcw aria-hidden className="h-5 w-5" /> รีเซ็ตรอบ <kbd className="kbd kbd-xs hidden sm:inline-flex">R</kbd>
        </button>
        <div className="grid grid-cols-2 gap-2 sm:contents">
          <button
            type="button"
            className="btn btn-outline h-auto min-h-12 flex-nowrap gap-1.5 whitespace-nowrap px-2 sm:gap-2 sm:px-4 border-base-300 sm:order-2"
            onClick={undo}
            disabled={reading || (!pending && !entries.length)}
          >
            <Undo2 aria-hidden className="hidden h-5 w-5 sm:block" /> <span className="sm:hidden">ย้อน 1 ข้อ</span><span className="hidden sm:inline">ย้อนข้อล่าสุด</span> <kbd className="kbd kbd-xs hidden sm:inline-flex">Z</kbd>
          </button>
          <button
            type="button"
            className="btn btn-outline h-auto min-h-12 flex-nowrap gap-1.5 whitespace-nowrap px-2 sm:gap-2 sm:px-4 border-base-300 sm:order-1"
            onClick={() => fileInput.current?.click()}
            disabled={busy}
          >
            <ImagePlus aria-hidden className="hidden h-5 w-5 sm:block" /> เลือกภาพ
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void judge(file);
          }}
        />
      </div>

      {/* the pages of this try, so a wrong reading can be spotted and taken back */}
      {/* the pages of this try (the prophecy only: the lead is the same on every page), newest at the top */}
      {entries.length > 0 && (
        <section aria-labelledby="wisdom-try-title">
          <h3 id="wisdom-try-title" className="mb-1.5 flex items-baseline gap-2 text-sm font-bold text-base-content">
            ข้อที่ตอบไปในรอบนี้
            <span className="hidden text-xs font-normal text-base-content/60 sm:inline">อ่านผิดข้อล่าสุด กด “ย้อนข้อล่าสุด” แล้ววางใหม่</span>
          </h3>
          <ol className="grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-2" aria-label="ข้อในรอบนี้">
            {entries
              .map((e, i) => ({ e, i }))
              .reverse()
              .map(({ e, i }) => {
                const latest = i === entries.length - 1;
                return (
                  <li
                    key={i}
                    className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 ${
                      latest ? "border-(--stone) bg-(--stone-soft)" : "border-base-300 bg-base-100"
                    }`}
                  >
                    <span className="w-6 shrink-0 text-right text-sm font-black tabular-nums text-base-content/60">{i + 1}</span>
                    <AnswerChip repeat={e.repeat} forced={e.rune === "exception"} />
                    <span className="line-clamp-2 min-w-0 flex-1 text-sm font-bold text-base-content" title={e.text}>
                      {prophecyOf(e.text) || e.text}
                    </span>
                    {e.rune === "exception" && (
                      <span className="shrink-0 rounded bg-error px-1.5 py-0.5 text-[11px] font-bold text-error-content">ตอบ ... (บัค)</span>
                    )}
                    {e.repeat && e.rune !== "exception" && (
                      <span className="shrink-0 rounded bg-warning/20 px-1.5 py-0.5 text-[11px] font-bold text-base-content">
                        = ข้อ {e.match + 1}
                      </span>
                    )}
                  </li>
                );
              })}
          </ol>
        </section>
      )}

      {/* helping the shared list is a side job: folded, so the quiz itself stays in view */}
      {drafts.length > 0 ? (
        <details className="group rounded-xl border border-base-300 bg-base-100">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-bold text-base-content">
            <Save aria-hidden className="h-4 w-4 text-(--stone-ink)" />
            ช่วยส่งคำถามเข้าคลัง
            <span className="rounded-full bg-(--stone) px-2 py-0.5 text-xs text-(--stone-on)">{drafts.length} รอตรวจ</span>
            <span className="hidden text-xs font-normal text-base-content/60 sm:inline">ไม่บังคับ · ทำหลังจบรอบได้</span>
            <ChevronDown aria-hidden className="ml-auto h-4 w-4 text-base-content/60 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-3">
            <WisdomDrafts
              drafts={drafts}
              knownKeys={known ? known.map((p) => textKey(p.text)) : null}
              state={saveState}
              onChange={setDrafts}
              onSave={() => void saveDrafts()}
            />
          </div>
        </details>
      ) : (
        <WisdomDrafts drafts={drafts} knownKeys={null} state={saveState} onChange={setDrafts} onSave={() => void saveDrafts()} />
      )}

      <details className="group rounded-xl border border-base-300 bg-base-100 px-3 py-2.5">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-base-content">
          <BookOpen aria-hidden className="h-4 w-4 text-(--stone-ink)" />
          {known ? `คลังประโยคที่เคยเจอ · ${known.length} ประโยค` : knownError ? "โหลดคลังประโยคไม่ได้" : "กำลังโหลดคลังประโยค..."}
          <ChevronDown aria-hidden className="ml-auto h-4 w-4 text-base-content/60 transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-2 text-xs text-base-content/70">
          ผู้เล่นช่วยกันเก็บไว้ดูว่าเกมมีคำถามกี่แบบ ไม่ได้ใช้ตัดสินคำตอบ (ตัดสินจากข้อก่อนหน้าในรอบเดียวกันเท่านั้น)
        </p>
        {known && known.length > 0 && (
          <ol className="mt-2 list-decimal space-y-1 pl-6 text-sm text-base-content">
            {known.map((p) => (
              <li key={p.id}>
                {p.text} <span className="text-xs text-base-content/60">· เจอ {p.seen} ครั้ง</span>
              </li>
            ))}
          </ol>
        )}
      </details>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-base-content/60">
        <p>
          ภาพอ่านในเครื่องคุณ ส่งออกไปแค่ข้อความ และเฉพาะตอนกดบันทึก · ไม่มีภาพใหม่เกิน {QUIZ_GAP_SECONDS} วิ จะนับเป็นรอบใหม่
        </p>
        <OcrStatus state={shownState} onRetry={startOcr} />
      </div>
    </div>
  );
}

/** "อ่าน" or "...", the two answers the Wisdom Book takes, each in one colour everywhere on the tool. */
function AnswerChip({ repeat, forced = false }: { repeat: boolean; forced?: boolean }) {
  return (
    <span
      className={`inline-flex h-6 min-w-12 shrink-0 items-center justify-center rounded-md px-2 text-sm font-black ${
        forced ? "bg-error text-error-content" : repeat ? "bg-warning text-warning-content" : "bg-(--stone) text-(--stone-on)"
      }`}
    >
      {forced || repeat ? "..." : "อ่าน"}
    </span>
  );
}

/** The panel that says what to press: how to start, the reading, the answer, or the question when it is too close. */
function AnswerPanel({
  reading,
  pending,
  last,
  entries,
  problem,
  dragging,
  onDecide,
  onChoose,
}: {
  reading: boolean;
  pending: Pending | null;
  last: Entry | undefined;
  entries: Entry[];
  problem: string;
  dragging: boolean;
  onDecide: (entry: Pending, repeat: boolean) => void;
  onChoose: () => void;
}) {
  const frame = "relative flex min-h-48 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 p-5 text-center";

  if (reading) {
    return (
      <div className={`${frame} border-(--stone) bg-(--stone-soft)`}>
        <span aria-hidden className="aw-scan absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-transparent via-(--stone)/25 to-transparent" />
        <Loader2 aria-hidden className="h-8 w-8 animate-spin text-(--stone-ink)" />
        <p className="mt-2 font-bold text-base-content">กำลังอ่านประโยค...</p>
      </div>
    );
  }

  if (pending) {
    const near = entries[pending.match];
    const diff = near ? compareMarks(pending.text, near.text) : null;
    return (
      <div className={`${frame} items-stretch border-info bg-base-200 text-left`} aria-live="assertive">
        <p className="text-center text-xl font-black text-base-content">ไม่แน่ใจ ช่วยดูหน่อย</p>
        <p className="text-center text-sm text-base-content/70">
          เหมือนข้อ {pending.match + 1} อยู่ {Math.round(pending.score * 100)}%
          {diff && diff.count > 0 && (
            <>
              {" "}· ตัวที่ต่าง<mark className="mx-1 rounded-sm bg-error/20 px-1 text-base-content underline decoration-error decoration-2 underline-offset-[0.35em]">ขีดเส้นใต้</mark>ไว้
            </>
          )}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <p className="rounded-lg bg-base-100 p-2.5 text-sm text-base-content">
            <span className="block text-xs font-bold text-base-content/60">ข้อนี้</span>
            <span className="text-base leading-loose font-bold">{diff ? diff.a : compared(pending.text)}</span>
          </p>
          {near && (
            <p className="rounded-lg bg-base-100 p-2.5 text-sm text-base-content">
              <span className="block text-xs font-bold text-base-content/60">ข้อ {pending.match + 1}</span>
              <span className="text-base leading-loose font-bold">{diff?.b}</span>
            </p>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn min-h-16 flex-col gap-0 border-0 bg-(--stone) text-(--stone-on) hover:bg-(--stone) hover:brightness-105"
            onClick={() => onDecide(pending, false)}
          >
            <span className="text-2xl font-black">อ่าน</span>
            <span className="text-xs font-normal">ไม่เหมือน · กด 1</span>
          </button>
          <button type="button" className="btn btn-warning min-h-16 flex-col gap-0" onClick={() => onDecide(pending, true)}>
            <span className="text-2xl font-black">...</span>
            <span className="text-xs font-normal">ซ้ำ · กด 2</span>
          </button>
        </div>
      </div>
    );
  }

  if (problem) {
    return (
      <div className={`${frame} border-error/60 bg-error/10`} role="alert">
        <p className="font-bold text-base-content">{problem}</p>
        <p className="mt-1 text-sm text-base-content/70">วางภาพใหม่ได้เลย</p>
      </div>
    );
  }

  if (!last) {
    return (
      <div
        className={`${frame} border-dashed ${dragging ? "border-(--stone) bg-(--stone-soft)" : "border-base-300 bg-base-200"}`}
      >
        <ClipboardPaste aria-hidden className="h-8 w-8 text-(--stone-ink)" />
        <p className="mt-2 text-lg font-black text-base-content">วางภาพคำถามข้อแรก</p>
        <ol className="mt-4 grid w-full max-w-2xl gap-2 text-left text-sm text-base-content sm:grid-cols-3">
          <Step n={1}>
            ครอปกล่องข้อความใน Wisdom Book <Keys keys={["Win", "Shift", "S"]} />
          </Step>
          <Step n={2}>
            วางที่ไหนก็ได้ในหน้านี้ <Keys keys={["Ctrl", "V"]} />
          </Step>
          <Step n={3}>กดในเกมตามคำที่ขึ้นตรงนี้ มีเวลาราว {QUIZ_SECONDS} วิ</Step>
        </ol>
        <button type="button" className="btn btn-ghost btn-sm mt-3 gap-1" onClick={onChoose}>
          <ImagePlus aria-hidden className="h-4 w-4" /> หรือเลือกภาพจากเครื่อง
        </button>
      </div>
    );
  }

  const prophecy = prophecyOf(last.text);
  if (last.rune === "exception") return <RunePanel last={last} prophecy={prophecy} number={entries.length} />;
  return (
    <div
      className={`${frame} ${last.repeat ? "border-warning bg-warning/15" : "border-(--stone) bg-(--stone-soft)"}`}
      aria-live="assertive"
    >
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-base-content/60">ข้อ {entries.length} ตอบ</p>
      <p
        className="mt-4 text-7xl font-black leading-none sm:text-8xl"
        style={{
          color: last.repeat
            ? "color-mix(in oklab, var(--color-warning) 55%, var(--color-base-content))"
            : "var(--stone-ink)",
        }}
      >
        {last.repeat ? (
          // three dots as large as the word "อ่าน", centred: the font sets "..." on its baseline, small and low
          <span className="flex h-[1em] items-center justify-center gap-[0.18em]" role="img" aria-label="...">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-[0.24em] w-[0.24em] rounded-full bg-current" />
            ))}
          </span>
        ) : (
          "อ่าน"
        )}
      </p>
      <p className="mt-2 text-sm font-bold text-base-content">
        {last.repeat ? `ซ้ำกับข้อ ${last.match + 1}` : "ประโยคใหม่ในรอบนี้"}
      </p>
      {last.rune === "elsewhere" && (
        <p className="mt-1 text-xs text-base-content/70">มีคำว่า{RUNE_WORD} แต่ไม่ใช่ข้อที่ {RUNE_AFTER_READS + 1} · ใช้กฎปกติ</p>
      )}
      {prophecy !== null ? (
        <p className="mt-3 max-w-2xl text-sm text-base-content/70">
          คำพยากรณ์ <strong className="text-lg font-black text-base-content">{prophecy || "?"}</strong> · {seconds(last.ms)}
        </p>
      ) : (
        <p className="mt-2 line-clamp-2 max-w-2xl text-xs text-base-content/60">
          อ่านได้ว่า “{last.text}” · {seconds(last.ms)}
        </p>
      )}
      <p className="mt-3 text-xs text-base-content/60">
        วางข้อถัดไปได้เลย <Keys keys={["Ctrl", "V"]} />
      </p>
    </div>
  );
}

/** The Rune exception's answer: "..." in red whatever the usual rule says, with why, and what the usual rule says, so
    the player answers as the bugged game expects and still knows the real answer. */
function RunePanel({ last, prophecy, number }: { last: Entry; prophecy: string | null; number: number }) {
  const usual =
    last.usual === "repeat" ? (
      <>
        <strong>...</strong> (ซ้ำกับข้อ {last.match + 1})
      </>
    ) : last.usual === "unsure" ? (
      <>ไม่แน่ใจ (คล้ายข้อ {last.match + 1} อยู่ {Math.round(last.score * 100)}%)</>
    ) : (
      <>
        <strong>อ่าน</strong> (ยังไม่เคยเห็นในรอบนี้)
      </>
    );
  return (
    <div
      className="relative flex min-h-48 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-error bg-error/10 p-5 text-center"
      aria-live="assertive"
    >
      <span className="absolute top-3 right-3 rounded-full bg-error px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-error-content">
        New Requirement
      </span>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-base-content/60">ข้อ {number} ตอบ</p>
      <p className="mt-4 text-7xl font-black leading-none text-error sm:text-8xl">
        <span className="flex h-[1em] items-center justify-center gap-[0.18em]" role="img" aria-label="...">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-[0.24em] w-[0.24em] rounded-full bg-current" />
          ))}
        </span>
      </p>
      <div className="mt-4 w-full max-w-xl rounded-xl border border-error bg-base-100 p-3 text-left text-sm text-base-content" role="alert">
        <p className="flex items-start gap-2 font-bold">
          <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <span>
            ตอนนี้ระบบในเกมบัค: ข้อ{RUNE_WORD}ที่มาหลังตอบ “อ่าน” ครบ {RUNE_AFTER_READS} ข้อ ต้องตอบ{" "}
            <span className="text-error">...</span> เสมอ
          </span>
        </p>
        <p className="mt-1.5 pl-6 text-base-content/80">ตาม Rule ปกติ ข้อนี้ควรตอบ {usual}</p>
      </div>
      {prophecy !== null ? (
        <p className="mt-3 max-w-2xl text-sm text-base-content/70">
          คำพยากรณ์ <strong className="text-lg font-black text-base-content">{prophecy || "?"}</strong> · {seconds(last.ms)}
        </p>
      ) : (
        <p className="mt-2 line-clamp-2 max-w-2xl text-xs text-base-content/60">
          อ่านได้ว่า “{last.text}” · {seconds(last.ms)}
        </p>
      )}
      <p className="mt-3 text-xs text-base-content/60">
        วางข้อถัดไปได้เลย <Keys keys={["Ctrl", "V"]} />
      </p>
    </div>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2 rounded-xl bg-base-100 p-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-(--stone) text-xs font-black text-(--stone-on)">
        {n}
      </span>
      <span className="leading-relaxed">{children}</span>
    </li>
  );
}

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="inline-flex items-center gap-0.5 whitespace-nowrap align-middle">
      {keys.map((k, i) => (
        <span key={k} className="inline-flex items-center gap-0.5">
          {i > 0 && <span className="text-base-content/50">+</span>}
          <kbd className="kbd kbd-xs">{k}</kbd>
        </span>
      ))}
    </span>
  );
}

function OcrStatus({ state, onRetry }: { state: OcrState; onRetry: () => void }) {
  if (state === "ready") return <span className="text-success">● ตัวอ่าน {OCR_NAME} พร้อม</span>;
  if (state === "error") {
    return (
      <button type="button" className="btn btn-link btn-xs px-0" onClick={onRetry}>
        โหลดตัวอ่านไม่สำเร็จ ลองอีกครั้ง
      </button>
    );
  }
  return (
    <span className="flex items-center gap-1">
      <Loader2 aria-hidden className="h-3 w-3 animate-spin" /> กำลังเตรียมตัวอ่าน {OCR_NAME} (ครั้งแรกราว {OCR_SIZE})
    </span>
  );
}
