"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ExternalLink, RotateCcw, Users } from "lucide-react";
import {
  DAILY,
  LUMINA_PROGRESS_KEY,
  LUMINA_SOURCE,
  MAPS,
  MIN_LEVEL,
  ORRIVANE_FRAGMENT,
  SHRINE,
  STEPS,
  TOTAL_EXP,
  TOTAL_JOB,
  type QuestStep,
  stepPins,
} from "@/data/lumina";
import { useRevealOnScroll } from "@/utils/useEffects";
import { readReached } from "./progress";
import MapOnDemand from "@/components/MapViewer/MapOnDemand";
import Minimap, { type Pin } from "./components/Minimap";
import StepCard from "./components/StepCard";
import Map3dDialog, { type View3d } from "./components/Map3dDialog";
import ThanatosCard from "./components/ThanatosCard";
import ShopTeaser from "./components/ShopTeaser";
import {
  ChapterHead,
  Coords,
  ItemTag,
  View3dButton,
  num,
} from "./components/parts";

/** The quest in three chapters, by where it happens. */
const CHAPTERS = [
  {
    id: "lm-ch1",
    mark: "I",
    title: "สัญญาณประหลาด",
    sub: "Prontera → Payon → Archer Village · ขั้น 1–3",
    steps: STEPS.slice(0, 3),
  },
  {
    id: "lm-ch2",
    mark: "II",
    title: "คำขอของชาว Ayothaya",
    sub: "Ayothaya · ขั้น 4–8",
    steps: STEPS.slice(3, 8),
  },
  {
    id: "lm-ch3",
    mark: "III",
    title: SHRINE.name,
    sub: "Memorial Dungeon · ขั้น 9",
    steps: STEPS.slice(8),
  },
];

const scrollToStep = (id: string) =>
  document
    .getElementById(`step-${id}`)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });

/** Episode guide of Project Lumina Episode 1 (see GLOSSARY): the main quest step by step in three chapters, the
    Daily quests and the Shrine of Memory. Finished steps are kept in this browser, the same for every character. */
export default function LuminaGuide() {
  const [reached, setReached] = useState(0);
  /** the step whose map is open in 3D */
  const [view3d, setView3d] = useState<View3d | null>(null);
  const sections = useRevealOnScroll<HTMLDivElement>(":scope > section");

  // Read after the first paint (the page is built ahead of time), then go to where the player stopped, once the
  // page has settled at its top
  useEffect(() => {
    const saved = readReached();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read only after hydration
    setReached(saved);
    const next = STEPS[saved];
    if (!saved || !next) return;
    const box = document.getElementById("scroller");
    let moved = false;
    const onScroll = () => (moved = true);
    const timer = window.setTimeout(() => {
      box?.removeEventListener("scroll", onScroll);
      if (!moved && (box?.scrollTop ?? 0) === 0) scrollToStep(next.id);
    }, 700);
    // let ScrollToStart put the page at its top first
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        box?.addEventListener("scroll", onScroll, { once: true }),
      ),
    );
    return () => {
      window.clearTimeout(timer);
      box?.removeEventListener("scroll", onScroll);
    };
  }, []);

  const save = (count: number) => {
    setReached(count);
    try {
      localStorage.setItem(LUMINA_PROGRESS_KEY, String(count));
    } catch {
      /* private mode: the ticks last until the page is closed */
    }
  };
  const isDone = (s: QuestStep) => STEPS.indexOf(s) < reached;
  // Steps are done in order: ticking one marks those before it too; unticking one undoes it and those after it
  const toggle = (s: QuestStep) =>
    save(isDone(s) ? STEPS.indexOf(s) : STEPS.indexOf(s) + 1);
  const finished = reached === STEPS.length;

  const next: QuestStep | undefined = STEPS[reached];
  const nextIndex = reached;
  const pinOf = (s: QuestStep): Pin[] => {
    const state = isDone(s) ? "done" : s === next ? "next" : "todo";
    return stepPins(s, STEPS.indexOf(s) + 1).map(({ npc, ...p }) => ({
      ...p,
      state,
      title: `${p.label} ${npc}`,
    }));
  };
  const steps = (list: QuestStep[]) => (
    <ol>
      {list.map((step, i) => (
        <StepCard
          key={step.id}
          step={step}
          index={STEPS.indexOf(step)}
          done={isDone(step)}
          next={step === next}
          last={i === list.length - 1}
          onToggle={() => toggle(step)}
          onView3d={setView3d}
        />
      ))}
    </ol>
  );
  const [ch1, ch2, ch3] = CHAPTERS;

  return (
    <div className="lumina min-h-full bg-(--lm-canvas) text-(--lm-ink)">
      {view3d && <Map3dDialog view={view3d} onClose={() => setView3d(null)} />}
      <div
        ref={sections}
        className="mx-auto max-w-6xl space-y-14 px-4 py-6 sm:px-6 sm:py-8"
      >
        {/* The cover */}
        <header className="lumina-cover relative overflow-hidden rounded-3xl px-6 py-8 shadow-xl sm:px-10 sm:py-10">
          <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-(--lm-hero-gold)">
                Episode guide · Ragnarok Online Classic
              </p>
              <h1
                aria-label="Project Lumina Episode 1"
                className="leading-none"
              >
                <span
                  aria-hidden
                  className="block text-sm font-bold uppercase tracking-[0.4em]"
                >
                  Project
                </span>
                <span
                  aria-hidden
                  className="block font-serif text-6xl font-bold italic text-(--lm-hero-gold) sm:text-7xl"
                >
                  Lumina
                </span>
                <span
                  aria-hidden
                  className="mt-3 inline-block rounded-full border border-(--lm-hero-gold)/70 px-3 py-1 text-xs font-bold uppercase tracking-[0.3em] text-(--lm-hero-gold)"
                >
                  Episode 1
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed opacity-90 sm:text-base">
                เควสหลัก 9 ขั้นจาก Prontera ถึง Ayothaya แล้วปิดท้ายด้วย Thanatos ใน
                Shrine of Memory ติ๊กขั้นที่ทำแล้ว หน้านี้จะจำไว้ให้ · Base Lv {MIN_LEVEL}{" "}
                ขึ้นไป
              </p>
              <nav aria-label="ไปยังบท" className="flex flex-wrap gap-2">
                {[
                  ...CHAPTERS.map((c) => ({
                    href: `#${c.id}`,
                    label: `${c.mark} · ${c.title}`,
                  })),
                  { href: "#lm-daily", label: "Daily quest" },
                ].map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    className="rounded-full border border-(--lm-hero-gold)/50 px-3 py-1 text-xs font-bold transition-colors hover:bg-(--lm-hero-gold) hover:text-[#3b1a12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lm-hero-gold)"
                  >
                    {l.label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="space-y-4">
              {/* Progress */}
              <div className="rounded-2xl bg-(--lm-paper) p-5 text-(--lm-ink) shadow-lg">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm font-bold text-(--lm-muted)">
                    ความคืบหน้า
                  </h2>
                  <p className="font-serif text-3xl font-bold tabular-nums">
                    {reached}
                    <span className="text-lg text-(--lm-muted)">
                      /{STEPS.length}
                    </span>
                  </p>
                </div>
                <ol aria-hidden className="mt-3 grid grid-cols-9 gap-1">
                  {STEPS.map((s) => (
                    <li
                      key={s.id}
                      className={`h-2 rounded-full transition-colors duration-300 ${
                        isDone(s)
                          ? "bg-(--lm-gold)"
                          : s === next
                            ? "bg-(--lm-maroon)"
                            : "bg-(--lm-line)"
                      }`}
                    />
                  ))}
                </ol>
                {next ? (
                  <button
                    type="button"
                    onClick={() => scrollToStep(next.id)}
                    className="mt-4 flex w-full items-center justify-between gap-2 rounded-xl bg-(--lm-maroon) px-4 py-2.5 text-left text-sm font-bold text-(--lm-on-maroon) transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lm-gold)"
                  >
                    <span>
                      ขั้นต่อไป {nextIndex + 1} · {next.npc}
                    </span>
                    <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
                  </button>
                ) : (
                  <p className="mt-4 rounded-xl bg-(--lm-gold)/25 px-4 py-2.5 text-center text-sm font-bold text-(--lm-gold-ink)">
                    จบเควสหลักแล้ว · ไปทำ Daily ต่อได้
                  </p>
                )}
                <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-(--lm-line) pt-3 text-sm">
                  <div>
                    <dt className="text-xs text-(--lm-muted)">EXP รวม</dt>
                    <dd className="font-bold tabular-nums">{num(TOTAL_EXP)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-(--lm-muted)">Job รวม</dt>
                    <dd className="font-bold tabular-nums">{num(TOTAL_JOB)}</dd>
                  </div>
                </dl>
                {reached > 0 && (
                  <button
                    type="button"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-(--lm-muted) hover:text-(--lm-ink)"
                    onClick={() => save(0)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                    ล้างแล้วเริ่มใหม่
                  </button>
                )}
              </div>
              <ShopTeaser place="cover" />
            </div>
          </div>
        </header>

        {/* I: Prontera and Payon */}
        <section aria-labelledby={ch1.id} className="space-y-6">
          <ChapterHead
            id={ch1.id}
            mark={ch1.mark}
            title={ch1.title}
            sub={ch1.sub}
          />
          <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <aside className="grid grid-cols-2 gap-3 self-start lg:sticky lg:top-20 lg:grid-cols-1">
              <Minimap map={MAPS.prontera} pins={pinOf(STEPS[0])} caption />
              <Minimap map={MAPS.payon} pins={pinOf(STEPS[1])} caption />
              <Minimap map={MAPS.archer} pins={pinOf(STEPS[2])} caption />
            </aside>
            {steps(ch1.steps)}
          </div>
        </section>

        {/* II: Ayothaya */}
        <section aria-labelledby={ch2.id} className="space-y-6">
          <ChapterHead
            id={ch2.id}
            mark={ch2.mark}
            title={ch2.title}
            sub={ch2.sub}
          />
          <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <aside className="space-y-2 self-start lg:sticky lg:top-20">
              <Minimap
                map={MAPS.ayothaya}
                pins={ch2.steps.flatMap(pinOf)}
                caption
                className="mx-auto w-full max-w-96"
              />
              <p className="text-center text-xs text-(--lm-muted)">
                หมุดตามเลขขั้น · ขั้นต่อไปเป็นสีแดง
              </p>
            </aside>
            {steps(ch2.steps)}
          </div>
        </section>

        {/* III: Shrine of Memory */}
        <section aria-labelledby={ch3.id} className="space-y-6">
          <ChapterHead
            id={ch3.id}
            mark={ch3.mark}
            title={ch3.title}
            sub={ch3.sub}
          />
          <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <aside className="space-y-3 self-start lg:sticky lg:top-20">
              <Minimap
                map={MAPS.ayothaya}
                pins={pinOf(STEPS[8])}
                caption
                className="mx-auto w-full max-w-72"
              />
              <ul className="space-y-1.5 rounded-2xl border border-(--lm-line) bg-(--lm-paper) p-4 text-sm">
                <li>
                  ทางเข้า <b>{SHRINE.entry.npc}</b>{" "}
                  <Coords map={SHRINE.entry.map.code} at={SHRINE.entry.at} />
                </li>
                <li>
                  Base Lv {MIN_LEVEL}+ · ต้องจบเควสหลักก่อน (รอบเนื้อเรื่องคือขั้น 9)
                </li>
                <li className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-(--lm-gold-ink)" aria-hidden />
                  ปาร์ตี้ {SHRINE.party} คนขึ้นไป
                </li>
              </ul>
            </aside>
            <div className="space-y-2">
              {steps(ch3.steps)}

              {/* The instance itself, in 3D: nothing loads until it is asked for; no pins until positions are recorded */}
              <figure className="ml-[3.25rem] space-y-2 sm:ml-14">
                <div className="h-[60vh] min-h-80 overflow-hidden rounded-2xl">
                  <MapOnDemand
                    name={SHRINE.map.code}
                    title={SHRINE.name}
                    size={SHRINE.map.size}
                    embedded
                    tone={{
                      frame: "lumina-cover h-full",
                      button:
                        "rounded-xl bg-(--lm-hero-gold) px-6 py-3 text-base font-bold text-[#3b1a12] shadow-lg transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lm-hero-gold)",
                    }}
                  />
                </div>
                <figcaption className="text-xs text-(--lm-muted)">
                  แผนที่ 3D ของ {SHRINE.name} ({SHRINE.map.code}) จากไฟล์ของเกม ·
                  ยังไม่ได้ปักตำแหน่ง NPC และ Thanatos
                </figcaption>
              </figure>
            </div>
          </div>

          {/* The boss, dressed as its game card, once for each mode, across the chapter's full width */}
          <div className="grid gap-5 lg:grid-cols-2">
            {SHRINE.modes.map((m) => (
              <ThanatosCard key={m.mode} mode={m} />
            ))}
          </div>
        </section>

        {/* Daily */}
        <section aria-labelledby="lm-daily" className="space-y-6">
          <ChapterHead
            id="lm-daily"
            mark="✦"
            title="Daily quest"
            sub="หลังจบเควสหลัก · ถือพร้อมกันได้ 3 เควส"
          />
          <div className="overflow-hidden rounded-2xl border border-(--lm-line) bg-(--lm-paper)">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-(--lm-hero) px-4 py-3 text-sm text-(--lm-hero-gold) sm:px-5">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  finished
                    ? "bg-(--lm-hero-gold) text-[#3b1a12]"
                    : "border border-(--lm-hero-gold)/60"
                }`}
              >
                {finished ? "พร้อมรับแล้ว" : `ปลดล็อกเมื่อจบขั้น ${STEPS.length}`}
              </span>
              <span>
                รับกับ <b>{DAILY.npc}</b>
              </span>
              <span className="font-mono text-xs opacity-90">
                {DAILY.map.code} {DAILY.at.x} {DAILY.at.y}
              </span>
              <View3dButton
                map={DAILY.map}
                onHero
                onOpen={() =>
                  setView3d({
                    title: `Daily quest · ${DAILY.npc}`,
                    map: DAILY.map,
                    pins: [{ ...DAILY.at, label: "D" }],
                  })
                }
              />
              <span className="ml-auto font-bold">
                รีเซ็ตทุกวัน {DAILY.reset} น.
              </span>
            </div>
            <ul className="divide-y divide-(--lm-line)">
              {DAILY.quests.map((q) => (
                <li
                  key={q.map.code}
                  className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 p-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:px-5"
                >
                  <Minimap map={q.map} className="w-18" />
                  <div>
                    <h3 className="font-bold">{q.map.name}</h3>
                    <p className="text-sm text-(--lm-muted)">
                      กำจัดมอนสเตอร์ในแผนที่ {q.kills} ตัว
                    </p>
                  </div>
                  <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:col-span-1 sm:justify-end">
                    <span className="font-bold text-(--lm-gold-ink)">
                      EXP {num(q.exp)} · Job {num(q.job)}
                    </span>
                    <ItemTag
                      item={ORRIVANE_FRAGMENT}
                      count={q.fragments}
                      size="sm"
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className="border-t border-(--lm-line) bg-(--lm-cream) px-4 py-2.5 text-sm sm:px-5">
              ครบ 3 เควสต่อวัน:{" "}
              <b>EXP {num(DAILY.quests.reduce((s, q) => s + q.exp, 0))}</b> และ{" "}
              <b>
                Orrivane Fragment{" "}
                {DAILY.quests.reduce((s, q) => s + q.fragments, 0)} ชิ้น
              </b>
            </p>
          </div>
        </section>

        {/* Where the Fragments go: the shop has its own page */}
        <section aria-labelledby="lm-shop" className="space-y-6">
          <ChapterHead
            id="lm-shop"
            mark="♛"
            title="Orrivane Shop · เอา Fragment ไปแลกอะไรได้บ้าง"
            sub="หน้าร้านแยกต่างหาก · กดการ์ดด้านล่างเพื่อเข้าไปดู"
          />
          <ShopTeaser place="section" />
        </section>

        <footer className="flex items-center gap-3 text-sm text-(--lm-muted)">
          <span aria-hidden className="h-px flex-1 bg-(--lm-line)" />
          <a
            href={LUMINA_SOURCE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
          >
            ที่มา: หน้าอีเวนต์ Project Lumina Episode 1
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <span aria-hidden className="h-px flex-1 bg-(--lm-line)" />
        </footer>
      </div>
    </div>
  );
}
