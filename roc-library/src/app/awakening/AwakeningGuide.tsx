"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, BookOpen, Check, ChevronDown, ExternalLink, MapPin, RotateCcw } from "lucide-react";
import {
  AWAKENING_PROGRESS_KEY,
  AWAKENING_SOURCE,
  MAPS,
  NPCS,
  PARTS,
  PERKS,
  REQUIREMENT,
  type PartId,
  type QuestPart,
} from "@/data/awakening";
import LightSets from "./components/LightSets";
import HuntList from "./components/HuntList";
import WisdomQuiz from "./components/WisdomQuiz";
import SpiritHunt from "./components/SpiritHunt";
import QuestMap from "./components/QuestMap";
import SealView from "./components/SealView";

/** The Reached step: how many parts are done, from the first. Read only in the browser, after hydration. */
const readReached = () => {
  try {
    const n = Number(localStorage.getItem(AWAKENING_PROGRESS_KEY) ?? "0");
    return Number.isInteger(n) ? Math.min(Math.max(n, 0), PARTS.length) : 0;
  } catch {
    return 0;
  }
};

const partAnchor = (id: PartId) => `aw-${id}`;
const WISDOM = PARTS.findIndex((p) => p.id === "wisdom");

/** Brings a part's top under the Navbar once the parts have opened and folded (two frames later). */
const goTo = (id: PartId) =>
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      document.getElementById(partAnchor(id))?.scrollIntoView({ behavior: "smooth", block: "start" }),
    ),
  );

/** The Awakening quest guide (see GLOSSARY): a checklist of its parts in the order the game asks for them. Only the
    part being worked on is open; a finished one folds to its title. Finished parts are kept in this browser, the same
    for every character. */
export default function AwakeningGuide() {
  const [reached, setReached] = useState(0);
  /** the parts opened by hand, apart from the current one */
  const [opened, setOpened] = useState<Set<PartId>>(new Set());
  /** the current part folded by hand */
  const [foldedCurrent, setFoldedCurrent] = useState(false);
  /** the part the player has just finished (and how many times), so its gem bursts once; never on load */
  const [earned, setEarned] = useState({ index: -1, count: 0 });

  // Read after the first paint (the page is built ahead of time), then go to the part being worked on
  useEffect(() => {
    const saved = readReached();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read only after hydration
    setReached(saved);
    const next = PARTS[saved];
    if (!saved || !next) return;
    const box = document.getElementById("scroller");
    const timer = window.setTimeout(() => {
      if ((box?.scrollTop ?? 0) === 0) goTo(next.id);
    }, 700);
    return () => window.clearTimeout(timer);
  }, []);

  const save = (count: number) => {
    setReached(count);
    setOpened(new Set());
    setFoldedCurrent(false);
    try {
      localStorage.setItem(AWAKENING_PROGRESS_KEY, String(count));
    } catch {
      /* private mode: the ticks last until the page is closed */
    }
  };

  const isOpen = (index: number) => (index === reached ? !foldedCurrent : opened.has(PARTS[index].id));
  const setOpen = (index: number, open: boolean) => {
    if (index === reached) return setFoldedCurrent(!open);
    setOpened((list) => {
      const next = new Set(list);
      if (open) next.add(PARTS[index].id);
      else next.delete(PARTS[index].id);
      return next;
    });
  };
  const openAndGo = (index: number) => {
    setOpen(index, true);
    goTo(PARTS[index].id);
  };

  // Parts are done in order: finishing one marks those before it too and opens the next; undoing one undoes those
  // after it
  const finish = (index: number) => {
    save(index + 1);
    setEarned((e) => ({ index, count: e.count + 1 }));
    const next = PARTS[index + 1];
    if (next) goTo(next.id);
  };
  const undo = (index: number) => {
    save(index);
    goTo(PARTS[index].id);
  };

  const body = (id: PartId): ReactNode => {
    switch (id) {
      case "light":
        return <LightSets />;
      case "darkness":
        return <HuntList />;
      case "wisdom":
        return <WisdomQuiz open={isOpen(WISDOM)} onPaste={() => setOpen(WISDOM, true)} />;
      case "spirit":
        return <SpiritHunt />;
      case "finish":
        return (
          <div className="grid max-w-xl grid-cols-2 gap-3">
            <QuestMap
              map={MAPS.church}
              pins={[{ x: NPCS.altar.x, y: NPCS.altar.y, label: "A", title: NPCS.altar.name }]}
            />
            <QuestMap map={MAPS.juno} pins={[{ x: NPCS.sage.x, y: NPCS.sage.y, label: "S", title: NPCS.sage.name }]} />
          </div>
        );
    }
  };

  return (
    <div className="awaken mx-auto max-w-5xl space-y-8 px-3 py-5 sm:px-6 sm:py-8">
      {/* the head: the night the Seal hangs in, with where the player is and the one thing most come back for */}
      <header className="aw-night relative isolate overflow-hidden rounded-[1.75rem] shadow-[0_30px_80px_-40px_rgb(76_52_180/0.7)]">
        {/* the Seal: the progress as a picture; a Stone pressed opens its part */}
        <div className="aw-seal-fade relative h-64 sm:h-72 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[58%]">
          <SealView reached={reached} onPick={openAndGo} />
        </div>

        <div className="relative px-5 pb-6 sm:px-8 sm:pb-8 md:min-h-[27rem] md:max-w-[29rem] md:py-10 lg:max-w-[32rem]">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#f0c96a]">ปลดผนึกแห่งพลัง · Unlocking the Seal</p>
          <h1 className="mt-2 text-4xl font-black leading-none tracking-tight text-white sm:text-6xl">Awakening Quest</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#cfc8e8] sm:text-base">
            เควสเปลี่ยนเป็นอาชีพ Awakened ({REQUIREMENT.tier} Base {REQUIREMENT.base} / Job {REQUIREMENT.job}) เก็บ Stone ทั้ง
            4 ตามลำดับ หน้านี้จำไว้ให้ว่าทำถึงขั้นไหน
          </p>

          <StoneRail reached={reached} onGo={openAndGo} />

          <button
            type="button"
            style={stoneStyle(PARTS[WISDOM])}
            className="aw-stone group mt-6 flex w-full items-center gap-3 rounded-2xl border border-(--stone)/60 bg-(--stone)/12 px-4 py-3 text-left transition-[background-color,box-shadow] hover:bg-(--stone)/22 hover:shadow-[0_0_28px_-6px_var(--stone)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--stone) sm:w-auto"
            onClick={() => openAndGo(WISDOM)}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--stone) text-(--stone-on)">
              <BookOpen aria-hidden className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-black text-white">Wisdom · ตัวช่วยตอบคำถาม</span>
              <span className="block text-xs text-[#cfc8e8]">
                วางภาพคำถามด้วย <kbd className="kbd kbd-xs border-white/20 bg-white/10 text-white">Ctrl</kbd>+
                <kbd className="kbd kbd-xs border-white/20 bg-white/10 text-white">V</kbd> ได้ทุกที่ในหน้านี้
              </span>
            </span>
            <ArrowRight aria-hidden className="ml-auto h-4 w-4 shrink-0 text-(--stone) transition-transform group-hover:translate-x-0.5" />
          </button>

          <details className="mt-5 text-sm text-[#cfc8e8]">
            <summary className="cursor-pointer font-bold text-white">ได้อะไรจาก Awakened และ NPC อยู่ไหน</summary>
            <ul className="mt-2 space-y-1">
              {PERKS.map((p) => (
                <li key={p} className="flex gap-2">
                  <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#7ee2a8]" />
                  {p}
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-start gap-2">
              <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c96a]" />
              <span>
                {NPCS.sage.name}:{" "}
                <span className="font-mono">
                  yuno {NPCS.sage.x} {NPCS.sage.y}
                </span>{" "}
                {NPCS.sage.note}
              </span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                href={AWAKENING_SOURCE}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#f0c96a] underline underline-offset-2"
              >
                หน้าอีเวนต์ทางการ <ExternalLink aria-hidden className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm min-h-10 gap-1 text-white hover:bg-white/10 disabled:bg-transparent disabled:text-white/35"
                onClick={() => save(0)}
                disabled={reached === 0}
              >
                <RotateCcw aria-hidden className="h-4 w-4" /> Reset ความคืบหน้า
              </button>
            </div>
          </details>
        </div>
      </header>

      {/* the rune path: one part after another, each lit by its Stone once earned */}
      <ol>
        {PARTS.map((part, i) => (
          <PartCard
            key={part.id}
            part={part}
            index={i}
            state={stateOf(i, reached)}
            open={isOpen(i)}
            ignite={earned.index === i ? earned.count : 0}
            onOpen={(open) => setOpen(i, open)}
            onFinish={() => finish(i)}
            onUndo={() => undo(i)}
          >
            {body(part.id)}
          </PartCard>
        ))}
      </ol>
    </div>
  );
}

type PartState = "done" | "current" | "later";

/** Sets a part's Stone colour on an element dressed with `.aw-stone` (globals.css). */
function stoneStyle(part: QuestPart, next?: QuestPart) {
  return { "--stone": part.color, ...(next ? { "--next": next.color } : {}) } as CSSProperties;
}

const stateOf = (i: number, reached: number): PartState => (i < reached ? "done" : i === reached ? "current" : "later");

/** The progress in the head: the five Stones on one thread, lit up to the part being worked on. Each jumps to its part. */
function StoneRail({ reached, onGo }: { reached: number; onGo: (index: number) => void }) {
  const current = PARTS[reached];
  const fill = (Math.min(reached, PARTS.length - 1) / (PARTS.length - 1)) * 100;
  return (
    <div className="mt-7">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <p className="text-[#cfc8e8]">
          {current ? (
            <>
              ทำอยู่:{" "}
              <span className="font-black" style={{ color: current.color }}>
                ขั้น {reached + 1} · {current.short}
              </span>
            </>
          ) : (
            <span className="font-black text-[#7ee2a8]">ทำครบทุกขั้นแล้ว</span>
          )}
        </p>
        <p className="text-2xl font-black tabular-nums text-white">
          {reached}
          <span className="text-base text-white/50">/{PARTS.length}</span>
        </p>
      </div>
      <ol className="relative mt-3 grid grid-cols-5">
        {/* the thread, filled to the current Stone */}
        <span aria-hidden className="absolute inset-x-[10%] top-[1.375rem] h-0.5 -translate-y-1/2 rounded bg-white/15">
          <span
            className="block h-full rounded bg-linear-to-r from-[#f5c542] via-[#9b6bff] to-[#38bdf8] transition-[width] duration-700 ease-out"
            style={{ width: `${fill}%` }}
          />
        </span>
        {PARTS.map((p, i) => {
          const state = stateOf(i, reached);
          return (
            <li key={p.id} className="relative flex justify-center">
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-label={`ไปขั้น ${i + 1} ${p.stone}${state === "done" ? " (ทำแล้ว)" : state === "current" ? " (ทำอยู่)" : ""}`}
                style={stoneStyle(p)}
                className="aw-stone group flex flex-col items-center gap-1.5 rounded-xl px-1 pb-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--stone)"
              >
                <span aria-hidden className="relative flex h-11 w-11 items-center justify-center">
                  <span
                    className={`absolute inset-2 rotate-45 rounded-[0.4rem] border-2 border-(--stone) transition-[background-color,scale] duration-300 group-hover:scale-110 ${
                      state === "done"
                        ? "bg-(--stone) shadow-[0_0_16px_var(--stone)]"
                        : state === "current"
                          ? "aw-breathe bg-[#0b0918]"
                          : "border-white/25 bg-[#0b0918]"
                    }`}
                  />
                  <span
                    className={`relative text-sm font-black ${
                      state === "done" ? "text-(--stone-on)" : state === "current" ? "text-white" : "text-white/45"
                    }`}
                  >
                    {state === "done" ? <Check className="h-4 w-4" strokeWidth={3.5} /> : i + 1}
                  </span>
                </span>
                <span
                  className={`hidden text-[11px] font-bold sm:block ${state === "later" ? "text-white/45" : "text-white"}`}
                >
                  {p.short}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The part's mark on the rune path: its Stone as a gem, filled once earned, breathing while worked on, an outline
    before that. `ignite` changes each time the player finishes this part, so the burst plays once per finish. */
function PathGem({ index, state, ignite }: { index: number; state: PartState; ignite: number }) {
  return (
    <span aria-hidden className="relative z-10 flex h-11 w-11 items-center justify-center">
      {ignite > 0 && <span key={ignite} className="aw-ignite absolute inset-2 rotate-45 rounded-md" />}
      <span
        key={`gem-${ignite}`}
        className={`absolute inset-1.5 rotate-45 rounded-md border-2 border-(--stone) transition-colors duration-500 ${
          ignite > 0 ? "aw-gem-pop" : ""
        } ${
          state === "done"
            ? "bg-(--stone) shadow-[0_0_14px_var(--stone)]"
            : state === "current"
              ? "aw-breathe bg-base-100"
              : "border-base-300 bg-base-100"
        }`}
      />
      <span
        className={`relative text-base font-black ${
          state === "done" ? "text-(--stone-on)" : state === "current" ? "text-(--stone-ink)" : "text-base-content/45"
        }`}
      >
        {state === "done" ? <Check className="h-5 w-5" strokeWidth={3} /> : index + 1}
      </span>
    </span>
  );
}

function PartCard({
  part,
  index,
  state,
  open,
  ignite,
  onOpen,
  onFinish,
  onUndo,
  children,
}: {
  part: QuestPart;
  index: number;
  state: PartState;
  open: boolean;
  ignite: number;
  onOpen: (open: boolean) => void;
  onFinish: () => void;
  onUndo: () => void;
  children: ReactNode;
}) {
  const id = partAnchor(part.id);
  const last = index === PARTS.length - 1;
  const next = PARTS[index + 1];
  // the Wisdom quiz is used against the clock: its tool comes first, its rules fold away
  const toolFirst = part.id === "wisdom";
  const brief = (
    <div>
      <ul className="list-disc space-y-1 pl-5 text-sm text-base-content/80">
        {part.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-base-content">
        <span className="font-bold">ได้รับ:</span> {part.reward}
      </p>
    </div>
  );
  return (
    <li
      id={id}
      style={stoneStyle(part, next)}
      className="aw-stone relative grid scroll-mt-20 grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 pb-4 sm:gap-x-5"
    >
      {/* the path to the next part: dim until this part is earned, then lit in its Stones' colours from the top */}
      {!last && (
        <span aria-hidden className="absolute bottom-0 left-[1.375rem] top-[3.4rem] w-0.5 -translate-x-1/2 bg-(--aw-path)">
          <span
            className={`block h-full origin-top bg-linear-to-b from-(--stone) to-(--next) transition-transform duration-700 ease-out ${
              state === "done" ? "scale-y-100" : "scale-y-0"
            }`}
          />
        </span>
      )}
      <div className="pt-4 sm:pt-5">
        <PathGem index={index} state={state} ignite={ignite} />
      </div>

      <section
        aria-labelledby={`${id}-title`}
        className={`aw-reveal min-w-0 overflow-hidden rounded-2xl border bg-base-100 transition-[border-color,box-shadow] duration-300 ${
          state === "current"
            ? "border-(--stone) shadow-[0_24px_60px_-28px_var(--stone)]"
            : "border-base-300 hover:border-(--stone-line)"
        }`}
      >
        {/* the whole head opens and folds the part */}
        <h2 id={`${id}-title`}>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            onClick={() => onOpen(!open)}
            className="flex w-full items-center gap-3 p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--stone) sm:p-5"
            style={
              state === "current"
                ? { backgroundImage: "radial-gradient(120% 140% at 0% 0%, var(--stone-soft), transparent 65%)" }
                : undefined
            }
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-(--stone-ink)">
                ขั้น {index + 1} · {part.stone}
                {state === "done" && <span className="ml-2 normal-case tracking-normal text-success">✓ ทำแล้ว</span>}
                {state === "current" && <span className="ml-2 normal-case tracking-normal">● ทำอยู่</span>}
              </span>
              <span
                className={`mt-0.5 block text-xl font-black leading-tight sm:text-2xl ${
                  state === "done" ? "text-base-content/60" : "text-base-content"
                }`}
              >
                <span className="text-(--stone-ink)">{part.short}</span>
                <span className="text-base-content/30"> · </span>
                {part.title}
              </span>
            </span>
            <ChevronDown
              aria-hidden
              className={`h-5 w-5 shrink-0 text-base-content/60 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
            />
          </button>
        </h2>

        {/* kept mounted while folded, so the Wisdom quiz still hears Ctrl+V and keeps its try; it unfolds smoothly and
            folds at once, so a part above folding never moves the one the page is scrolling to */}
        <div
          id={`${id}-body`}
          inert={!open}
          className={`grid ${open ? "grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out" : "grid-rows-[0fr]"}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={`space-y-5 px-4 pb-5 sm:px-5 ${open ? "" : "invisible"}`}>
              {toolFirst ? (
                <>
                  {children}
                  <details className="text-sm">
                    <summary className="cursor-pointer font-bold text-base-content">วิธีเล่นขั้นนี้</summary>
                    <div className="mt-2">{brief}</div>
                  </details>
                </>
              ) : (
                <>
                  {brief}
                  {children}
                </>
              )}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-base-content/10 pt-4">
                {state === "done" ? (
                  <button type="button" className="btn btn-ghost btn-sm min-h-10 gap-1" onClick={onUndo}>
                    <RotateCcw aria-hidden className="h-4 w-4" /> ยังไม่ได้ทำขั้นนี้
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn min-h-12 gap-2 rounded-xl border-0 bg-(--stone) text-(--stone-on) shadow-[0_10px_30px_-12px_var(--stone)] hover:bg-(--stone) hover:brightness-105"
                    onClick={onFinish}
                  >
                    <Check aria-hidden className="h-5 w-5" />
                    {last ? "เสร็จแล้ว เป็น Awakened" : "เสร็จขั้นนี้ ไปขั้นต่อไป"}
                    {!last && <ArrowRight aria-hidden className="h-4 w-4" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </li>
  );
}
