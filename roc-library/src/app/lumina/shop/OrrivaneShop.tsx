"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Minus,
  Plus,
  HelpCircle,
  Info,
  X,
} from "lucide-react";
import {
  DAILY,
  ORRIVANE_FRAGMENT,
  STEPS,
  type LuminaItem,
} from "@/data/lumina";
import {
  BOX,
  CARD_ITEMS,
  COSTUME_BONUS,
  COSTUME_CROWN,
  CROWNS,
  CROWN_RULES,
  CHARACTERS_KEY,
  MAX_CHARACTERS,
  daysFor,
  splitOf,
  ESSENCE,
  ESSENCE_POOL,
  SHOP_NPC,
  SHOP_SOURCE,
  TRADES,
  costOf,
  moveRulesOf,
  type MoveRules,
} from "@/data/luminaShop";
import { useRevealOnScroll } from "@/utils/useEffects";
import Minimap from "../components/Minimap";
import Map3dDialog, { type View3d } from "../components/Map3dDialog";
import {
  ChapterHead,
  Coords,
  ItemTag,
  View3dButton,
  num,
} from "../components/parts";
import { readReached } from "../progress";
import ShopItemCard from "./ShopItemCard";

/** Orrivane Fragments the three Daily quests give in one day */
const PER_DAY = DAILY.quests.reduce((s, q) => s + q.fragments, 0);

const SECTIONS = [
  { href: "#os-trades", label: "แลกอะไร ใช้เท่าไหร่" },
  { href: "#os-essence", label: "เปิด Essence" },
  { href: "#os-items", label: "การ์ดไอเท็ม" },
];

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lm-gold)";

/** One of the two Move rules that change how an item is gathered: allowed, not allowed or unknown. */
function MoveTag({
  ok,
  yes,
  no,
}: {
  ok: boolean | null;
  yes: string;
  no: string;
}) {
  const Icon = ok === null ? HelpCircle : ok ? Check : X;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
        ok === null
          ? "border border-dashed border-(--lm-line) text-(--lm-muted)"
          : ok
            ? "bg-(--lm-done)/15 text-(--lm-done)"
            : "bg-(--lm-maroon)/10 text-(--lm-maroon)"
      }`}
    >
      <Icon className="h-3.5 w-3.5 stroke-3" aria-hidden />
      {ok === null ? `${yes} ?` : ok ? yes : no}
    </span>
  );
}

function MoveTags({ rules }: { rules: MoveRules }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <MoveTag ok={rules.trade} yes="เทรดได้" no="เทรดไม่ได้" />
      <MoveTag ok={rules.storage} yes="เข้าคลังได้" no="เข้าคลังไม่ได้" />
    </span>
  );
}

/** One item of a trade as the game's exchange window shows it: its picture large with the count on it, and its
    name under it; the item you get is framed in gold. */
function Slot({
  item,
  count,
  got = false,
}: {
  item: LuminaItem;
  count: number;
  got?: boolean;
}) {
  return (
    <span
      className={`flex flex-col items-center gap-1.5 text-center ${got ? "" : "w-24"}`}
    >
      <span
        className={`relative flex h-18 w-15 items-center justify-center rounded-xl bg-white p-1 ${
          got ? "ring-3 ring-(--lm-gold)" : "ring-1 ring-(--lm-line)"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/assets/images/lumina/items/${item.picture ?? item.id}.png`}
          alt=""
          className="max-h-full max-w-full object-contain"
        />
        <span className="absolute -right-2 -bottom-2 rounded-full bg-(--lm-maroon) px-2 py-0.5 text-sm font-bold tabular-nums text-(--lm-on-maroon) shadow">
          ×{num(count)}
        </span>
      </span>
      {!got && (
        <span className="text-sm leading-tight text-(--lm-ink)">
          {item.name
            .replace(/^Orrivane /, "")
            .replace(/^Costume Orrivane /, "Costume ")}
        </span>
      )}
    </span>
  );
}

/** The items the card viewer offers: each shop item, then the Crown of the chosen job. */
type CardTab = LuminaItem | "crown";

/** Orrivane Shop (see GLOSSARY): what each trade asks for, what it comes to in Orrivane Fragments, and whether each
    item can be traded or stored. */
export default function OrrivaneShop() {
  const [reached, setReached] = useState(0);
  const [view3d, setView3d] = useState<View3d | null>(null);
  const [tab, setTab] = useState<CardTab>(ORRIVANE_FRAGMENT);
  const [job, setJob] = useState(CROWNS[0]);
  /** Daily characters (see GLOSSARY) gathering Fragments */
  const [chars, setChars] = useState(1);
  const sections = useRevealOnScroll<HTMLDivElement>(":scope > section");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read only after hydration
    setReached(readReached());
    const saved = Number(localStorage.getItem(CHARACTERS_KEY));
    if (Number.isInteger(saved) && saved >= 1 && saved <= MAX_CHARACTERS)
      setChars(saved);
  }, []);
  const changeChars = (n: number) => {
    const next = Math.min(Math.max(n, 1), MAX_CHARACTERS);
    setChars(next);
    try {
      localStorage.setItem(CHARACTERS_KEY, String(next));
    } catch {
      /* private mode: kept until the page is closed */
    }
  };
  const open = reached === STEPS.length;
  const shown = tab === "crown" ? job.item : tab;

  return (
    <div className="lumina min-h-full bg-(--lm-canvas) text-(--lm-ink)">
      {view3d && <Map3dDialog view={view3d} onClose={() => setView3d(null)} />}

      {/* Way back to the quest, and the page's parts, kept in reach while scrolling */}
      <nav
        aria-label="นำทางหน้า Orrivane Shop"
        className="sticky top-16 z-30 border-b border-(--lm-line) bg-(--lm-canvas)/95 backdrop-blur"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6">
          <Link
            href="/lumina"
            prefetch={false}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--lm-maroon) px-3.5 py-1.5 text-sm font-bold text-(--lm-on-maroon) transition-transform hover:-translate-x-0.5 ${FOCUS}`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            หน้าเควส Lumina
          </Link>
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-(--lm-line)" />
          {SECTIONS.map((s) => (
            <a
              key={s.href}
              href={s.href}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold text-(--lm-muted) transition-colors hover:bg-(--lm-cream) hover:text-(--lm-ink) ${FOCUS}`}
            >
              {s.label}
            </a>
          ))}
        </div>
      </nav>

      <div
        ref={sections}
        className="mx-auto max-w-6xl space-y-16 px-4 py-6 sm:px-6 sm:py-8"
      >
        {/* The cover */}
        <header className="lumina-cover relative overflow-hidden rounded-3xl px-6 py-8 shadow-xl sm:px-10 sm:py-10">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-(--lm-hero-gold)">
                Project Lumina Episode 1 · หลังจบเควสหลัก
              </p>
              <h1 className="font-serif text-5xl font-bold italic leading-none text-(--lm-hero-gold) sm:text-6xl">
                Orrivane Shop
              </h1>
              <p className="max-w-xl text-base leading-relaxed opacity-95">
                เอา Orrivane Fragment ไปแลกเป็น Essence, Piece, Jewel, Box และ
                Orrivane Crown ทุกขั้นบอกว่าใช้อะไรเท่าไหร่ รวมเป็นกี่ Fragment
                และเทรดหรือเข้าคลังได้ไหม
              </p>
              <dl className="flex flex-wrap gap-3">
                <div className="rounded-xl border border-(--lm-hero-gold)/40 px-4 py-2">
                  <dt className="text-xs opacity-80">Daily ครบ 3 เควส ต่อตัว</dt>
                  <dd className="font-serif text-2xl font-bold text-(--lm-hero-gold)">
                    {PER_DAY}{" "}
                    <span className="font-sans text-sm">Fragment / วัน</span>
                  </dd>
                </div>
                <div className="rounded-xl border border-(--lm-hero-gold)/40 px-4 py-2">
                  <dt className="text-xs opacity-80">Crown 1 ชิ้น</dt>
                  <dd className="font-serif text-2xl font-bold text-(--lm-hero-gold)">
                    {num(costOf(TRADES[TRADES.length - 1]).fragments)}{" "}
                    <span className="font-sans text-sm">
                      Fragment + Costume
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            {/* Where the NPC stands */}
            <div className="rounded-2xl bg-(--lm-paper) p-4 text-(--lm-ink) shadow-lg">
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-4">
                <Minimap
                  map={SHOP_NPC.map}
                  pins={[
                    {
                      ...SHOP_NPC.at,
                      label: "S",
                      state: "next",
                      title: SHOP_NPC.npc,
                    },
                  ]}
                />
                <div className="space-y-2">
                  <p className="text-xs text-(--lm-muted)">แลกกับ NPC</p>
                  <p className="text-lg font-bold leading-none">
                    {SHOP_NPC.npc}
                  </p>
                  <p className="flex flex-wrap items-center gap-1.5">
                    <Coords map={SHOP_NPC.map.code} at={SHOP_NPC.at} />
                    <View3dButton
                      map={SHOP_NPC.map}
                      onOpen={() =>
                        setView3d({
                          title: `Orrivane Shop · ${SHOP_NPC.npc}`,
                          map: SHOP_NPC.map,
                          pins: [{ ...SHOP_NPC.at, label: "S" }],
                        })
                      }
                    />
                  </p>
                </div>
              </div>
              <p
                className={`mt-3 rounded-xl px-3 py-2 text-center text-sm font-bold ${
                  open
                    ? "bg-(--lm-gold)/25 text-(--lm-gold-ink)"
                    : "border border-dashed border-(--lm-line) text-(--lm-muted)"
                }`}
              >
                {open
                  ? "จบเควสหลักแล้ว · แลกได้เลย"
                  : `เปิดเมื่อจบ Main Story (ทำไปแล้ว ${reached}/${STEPS.length} ขั้น)`}
              </p>
            </div>
          </div>
        </header>

        {/* The trades, as a ladder: each rung is made from the one above */}
        <section aria-labelledby="os-trades" className="scroll-mt-32 space-y-6">
          <ChapterHead
            id="os-trades"
            mark="✦"
            title="แลกอะไร ใช้อะไรเท่าไหร่"
            sub="แลกได้ครั้งละ 1 ชิ้น · ทุกขั้นคิดย้อนกลับเป็น Orrivane Fragment"
          />

          {/* How many Daily characters gather Fragments: shortens what is made from Pieces upward */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-(--lm-line) bg-(--lm-paper) p-4 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="font-bold">ทำ Daily กี่ตัว</p>
              <p className="text-sm text-(--lm-muted)">
                Piece ขึ้นไปเทรดหรือฝากคลังรวมกันได้ จึงแบ่งกันทำได้ ส่วน Fragment กับ
                Essence แต่ละตัวต้องเก็บเอง
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div
                role="group"
                aria-label="จำนวนตัวละครที่ทำ Daily"
                className="flex items-center overflow-hidden rounded-xl border border-(--lm-gold)"
              >
                <button
                  type="button"
                  aria-label="ลดจำนวนตัว"
                  disabled={chars <= 1}
                  onClick={() => changeChars(chars - 1)}
                  className={`flex h-11 w-11 items-center justify-center text-(--lm-gold-ink) hover:bg-(--lm-cream) disabled:opacity-35 disabled:hover:bg-transparent ${FOCUS}`}
                >
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <output
                  aria-live="polite"
                  className="min-w-16 border-x border-(--lm-gold) px-2 text-center font-serif text-2xl font-bold tabular-nums leading-11"
                >
                  {chars}
                  <span className="ml-1 font-sans text-sm">ตัว</span>
                </output>
                <button
                  type="button"
                  aria-label="เพิ่มจำนวนตัว"
                  disabled={chars >= MAX_CHARACTERS}
                  onClick={() => changeChars(chars + 1)}
                  className={`flex h-11 w-11 items-center justify-center text-(--lm-gold-ink) hover:bg-(--lm-cream) disabled:opacity-35 disabled:hover:bg-transparent ${FOCUS}`}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <p className="text-sm">
                รวม{" "}
                <b className="text-(--lm-maroon)">
                  {num(PER_DAY * chars)} Fragment
                </b>
                <br />
                ต่อวัน
              </p>
            </div>
          </div>
          <ul className="space-y-4">
            {TRADES.map((t) => {
              const cost = costOf(t);
              const rules = t.get.id ? moveRulesOf(t.get.id) : CROWN_RULES;
              const isCrown = !t.get.id;
              const solo = daysFor(t, 1, PER_DAY);
              const days = daysFor(t, chars, PER_DAY);
              const own = chars > 1 && !splitOf(t).units.length;
              return (
                <li
                  key={t.get.name}
                  className={`overflow-hidden rounded-2xl border bg-(--lm-paper) ${
                    isCrown
                      ? "border-(--lm-gold) shadow-md"
                      : "border-(--lm-line)"
                  }`}
                >
                  <div className="grid gap-x-6 gap-y-4 p-4 sm:p-5 md:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_13rem] lg:items-center">
                    {/* The trade, read as the NPC asks it: what you give, then what you get */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-4">
                      <div className="flex flex-wrap items-start gap-3">
                        {t.give.map((g) => (
                          <Slot key={g.item.id} item={g.item} count={g.count} />
                        ))}
                      </div>
                      <ArrowRight
                        className="h-7 w-7 shrink-0 text-(--lm-gold)"
                        aria-label="แลกได้"
                      />
                      <Slot item={t.get} count={1} got />
                    </div>

                    {/* What you get, and whether it can move */}
                    <div className="min-w-0 space-y-2">
                      <p className="text-sm font-bold text-(--lm-muted)">ได้</p>
                      <h3 className="text-xl leading-tight font-bold">
                        {t.get.name}
                      </h3>
                      <MoveTags rules={rules} />
                    </div>

                    {/* What it comes to */}
                    <dl className="grid grid-cols-2 gap-3 rounded-xl bg-(--lm-cream) p-3 md:col-span-2 lg:col-span-1 lg:grid-cols-1 lg:text-right">
                      <div>
                        <dt className="text-sm font-bold text-(--lm-muted)">
                          รวมใช้ Fragment
                        </dt>
                        <dd className="font-serif text-3xl font-bold tabular-nums leading-tight text-(--lm-maroon)">
                          {num(cost.fragments)}
                        </dd>
                        {cost.apart.map((a) => (
                          <dd key={a.item.id} className="text-sm font-bold">
                            + Costume Crown {a.count} ชิ้น
                          </dd>
                        ))}
                      </div>
                      <div>
                        <dt className="text-sm font-bold text-(--lm-muted)">
                          ทำ Daily{chars > 1 ? ` ${chars} ตัว` : ""}
                        </dt>
                        <dd className="text-lg font-bold">
                          {chars > 1 && days !== solo && (
                            <s className="mr-1.5 text-base font-normal text-(--lm-muted)">
                              {num(solo)}
                            </s>
                          )}
                          ≈ {num(days)} วัน
                        </dd>
                        {own && (
                          <dd className="text-sm text-(--lm-muted)">
                            แต่ละตัวต้องทำเอง
                          </dd>
                        )}
                      </div>
                    </dl>
                  </div>

                  {/* What else to know */}
                  {(t.note || isCrown) && (
                    <p className="border-t border-(--lm-line) bg-(--lm-canvas)/50 px-4 py-2.5 text-sm sm:px-5">
                      {t.note}
                      {isCrown &&
                        `Costume Crown ได้จากเปิด Essence หรือซื้อจากผู้เล่นอื่น${
                          chars > 1
                            ? " · ตัวที่แลก Crown ต้องเก็บ Essence 8 อัน (800 Fragment) เอง ส่วน Piece สำหรับ Jewel ให้ตัวอื่นช่วยทำได้"
                            : ""
                        }`}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          {/* What the Move rules mean for gathering */}
          <aside className="rounded-2xl border border-(--lm-gold)/60 bg-(--lm-cream) p-5">
            <h3 className="flex items-center gap-2 text-lg font-bold text-(--lm-gold-ink)">
              <Info className="h-5 w-5" aria-hidden />
              ควรรู้ก่อนแลก
            </h3>
            <ul className="mt-3 grid gap-4 md:grid-cols-3">
              <li className="space-y-1.5">
                <MoveTag ok={false} yes="" no="เทรด/คลังไม่ได้" />
                <p>
                  <b>Fragment</b> และ <b>Essence</b> ต้องเก็บ แลก
                  และใช้บนตัวละครเดียวกัน
                </p>
              </li>
              <li className="space-y-1.5">
                <MoveTag ok yes="เทรดได้" no="" />
                <p>
                  <b>Piece</b>, <b>Jewel</b> และ <b>Costume Crown</b>{" "}
                  ซื้อจากผู้เล่นอื่นได้ Costume Crown จึงไม่ต้องรอสุ่มจาก Essence อย่างเดียว
                </p>
              </li>
              <li className="space-y-1.5">
                <MoveTag ok yes="เข้าคลังได้" no="" />
                <p>
                  <b>Orrivane Crown</b> เทรดไม่ได้ แต่ฝากคลังแล้ว
                  ย้ายให้ตัวละครอื่นในไอดีเดียวกันได้
                </p>
              </li>
            </ul>
            <p className="mt-4 text-sm text-(--lm-muted)">
              {BOX.name} ยังไม่มีการ์ดในประกาศ จึงยังไม่ทราบว่าเทรดหรือเข้าคลังได้ไหม ·
              Fragment ได้จาก Daily quest และ Thanatos
            </p>
          </aside>
        </section>

        {/* What an Essence may give */}
        <section
          aria-labelledby="os-essence"
          className="scroll-mt-32 space-y-6"
        >
          <ChapterHead
            id="os-essence"
            mark="?"
            title={`เปิด ${ESSENCE.name} ได้อะไร`}
            sub="สุ่มได้ 1 อย่างจากรายการนี้ · ประกาศไม่บอกโอกาส"
          />
          <ul className="grid gap-px overflow-hidden rounded-2xl border border-(--lm-line) bg-(--lm-line) sm:grid-cols-2 lg:grid-cols-3">
            {ESSENCE_POOL.map((p) => (
              <li
                key={`${p.item.name}-${p.count}`}
                className="space-y-1.5 bg-(--lm-paper) p-4 sm:first:col-span-2"
              >
                <span className="font-bold">
                  <ItemTag item={p.item} count={p.count} />
                </span>
                {p.note && (
                  <p className="text-sm text-(--lm-muted)">{p.note}</p>
                )}
                {p.item.id === COSTUME_CROWN.id && (
                  <p className="text-sm text-(--lm-muted)">{COSTUME_BONUS}</p>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* The items' cards, one at a time */}
        <section
          aria-labelledby="os-items"
          className="relative scroll-mt-32 space-y-6"
        >
          <ChapterHead
            id="os-items"
            mark="◆"
            title="การ์ดไอเท็ม"
            sub="คำอธิบายจากเกม · Drop / Trade / Storage / Cart / Sell at NPC / Enchant จากการ์ดในประกาศ"
          />
          <div className="space-y-3">
            <div
              role="group"
              aria-label="เลือกไอเท็ม"
              className="flex flex-wrap gap-2"
            >
              {[...CARD_ITEMS, "crown" as const].map((t) => {
                const item = t === "crown" ? job.item : t;
                const label = t === "crown" ? "Orrivane Crown" : t.name;
                const on = tab === t;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTab(t)}
                    className={`inline-flex items-center gap-2 rounded-xl border py-1.5 pr-3 pl-1.5 text-sm font-bold transition-colors ${FOCUS} ${
                      on
                        ? "border-(--lm-maroon) bg-(--lm-maroon) text-(--lm-on-maroon)"
                        : "border-(--lm-line) bg-(--lm-paper) hover:border-(--lm-gold)"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/assets/images/lumina/items/${item.picture ?? item.id}.png`}
                      alt=""
                      className="h-8 w-6 rounded bg-white object-contain"
                    />
                    {label}
                  </button>
                );
              })}
            </div>
            {tab === "crown" && (
              <div
                role="group"
                aria-label="เลือกอาชีพ"
                className="flex flex-wrap gap-1.5 rounded-xl bg-(--lm-cream) p-2"
              >
                {CROWNS.map((c) => (
                  <button
                    key={c.item.id}
                    type="button"
                    aria-pressed={c === job}
                    onClick={() => setJob(c)}
                    className={`rounded-full px-3 py-1 text-sm font-bold transition-colors ${FOCUS} ${
                      c === job
                        ? "bg-(--lm-gold) text-[#3b1a12]"
                        : "text-(--lm-muted) hover:bg-(--lm-paper) hover:text-(--lm-ink)"
                    }`}
                  >
                    {c.job}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ShopItemCard item={shown} rules={moveRulesOf(shown.id)} />
          <p className="sr-only" aria-live="polite">
            แสดงการ์ด {shown.name}
          </p>
        </section>

        {/* Back to the quest */}
        <Link
          href="/lumina"
          prefetch={false}
          className={`lumina-cover group flex items-center gap-4 rounded-2xl px-5 py-5 shadow-lg transition-transform hover:-translate-y-0.5 ${FOCUS}`}
        >
          <ArrowLeft
            className="h-6 w-6 shrink-0 text-(--lm-hero-gold) transition-transform group-hover:-translate-x-1"
            aria-hidden
          />
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold text-(--lm-hero-gold)">
              กลับหน้าเควส Project Lumina
            </span>
            <span className="block text-sm opacity-90">
              เควสหลัก 9 ขั้น, Daily quest ที่ให้ Fragment และ Thanatos
            </span>
          </span>
        </Link>

        <footer className="flex items-center gap-3 text-sm text-(--lm-muted)">
          <span aria-hidden className="h-px flex-1 bg-(--lm-line)" />
          <a
            href={SHOP_SOURCE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
          >
            ที่มา: หน้าอีเวนต์ Lumina Shop &amp; Enchant
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <span aria-hidden className="h-px flex-1 bg-(--lm-line)" />
        </footer>
      </div>
    </div>
  );
}
