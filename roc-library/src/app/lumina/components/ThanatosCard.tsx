import { Crown } from "lucide-react";
import {
  ElementDot,
  MonsterElementLists,
  Stat,
} from "@/components/MonsterStats";
import type { SHRINE } from "@/data/lumina";
import { ItemTag, Shot, num } from "./parts";

type BossMode = (typeof SHRINE.modes)[number];

/**
 * Thanatos of one mode, dressed as the game's own monster card: a gold frame, the name plate on top with the mode
 * where the card's slot count sits, the monster in a maroon window with the MVP seal (left of the data on a wide
 * screen), then its HP, stats and element table (always shown) and what it drops, its card by its illustration.
 */
export default function ThanatosCard({ mode: b }: { mode: BossMode }) {
  const m = b.mob;
  const hard = b.mode === "Hard";
  const card = b.drops.find((item) => item.card);
  const others = b.drops.filter((item) => item !== card);
  return (
    <article className="rounded-[18px] bg-[linear-gradient(160deg,#f6e3a1,#c9a24a_30%,#8a5a14_65%,#e2bf6e)] p-[5px] shadow-[0_6px_18px_-6px_rgb(59_26_18/0.45)]">
      <div className="flex h-full flex-col overflow-hidden rounded-[14px] bg-(--lm-paper)">
        {/* name plate */}
        <header className="flex items-center gap-2 border-b-2 border-(--lm-gold) bg-[linear-gradient(#fdf8ee,#efe0c2)] px-3 py-1.5 text-[#3b1a12]">
          <h3 className="min-w-0 flex-1 truncate font-serif text-lg font-bold uppercase tracking-wider">
            {m.name}
          </h3>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold">
            <span
              aria-hidden
              className={`h-3 w-3 rounded-full ring-1 ring-[#3b1a12]/40 ${hard ? "bg-(--lm-maroon)" : "bg-[#5b4a40]"}`}
            />
            {b.mode}
          </span>
        </header>

        {/* a portrait card on a phone; on a wide screen the picture stands at the left and the data at the right */}
        <div className="flex flex-1 flex-col sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* picture window */}
          <div className="lumina-cover relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b-2 border-(--lm-gold) sm:aspect-auto sm:min-h-72 sm:border-b-0 sm:border-r-2">
            <div
              aria-hidden
              className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgb(226_191_110/0.35),transparent_60%)]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={m.image}
              alt={`Thanatos โหมด ${b.mode}`}
              loading="lazy"
              className="relative max-h-[78%] max-w-[78%] object-contain drop-shadow-[0_4px_6px_rgb(0_0_0/0.5)]"
            />
            <span className="absolute bottom-2 right-2 flex h-14 w-14 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-[#8a5a14] bg-[radial-gradient(circle_at_35%_30%,#fbe7a6,#d9b25a_60%,#a8761e)] text-[#5a0f14] shadow-md">
              <Crown aria-hidden className="h-4 w-4" strokeWidth={2.5} />
              <span className="font-serif text-xs font-black leading-none">
                MVP
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-3 p-4 text-sm">
            <div>
              <p className="text-2xl font-bold leading-none tabular-nums text-(--lm-gold-ink)">
                <span className="mr-1.5 text-sm text-(--lm-muted)">HP</span>
                {num(m.hp)}
              </p>
              <p className="mt-1.5 text-(--lm-muted)">
                Lv {m.lv} · {m.race} · {m.scale}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-(--lm-muted)">
                <ElementDot element={m.property.split(" ")[0]} />
                {m.property}
              </p>
            </div>

            {/* details, always shown */}
            <dl className="grid grid-cols-3 gap-2 text-center">
              <Stat label="DEF" value={m.def} />
              <Stat label="MDEF" value={m.mdef} />
              <Stat label="HIT" value={m.hit ?? "–"} />
            </dl>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <MonsterElementLists element={m.element} />
            </div>

            {/* drops: the card by its own illustration, the rest beside it */}
            <div className="mt-auto border-t border-(--lm-line) pt-3">
              <h4 className="mb-2 text-xs text-(--lm-muted)">ดรอป</h4>
              <div className="flex gap-3">
                {card && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/assets/images/lumina/items/${card.card}.webp`}
                    alt={card.name}
                    width={300}
                    height={400}
                    loading="lazy"
                    className="w-16 shrink-0 self-start rounded-md shadow-[0_3px_8px_-2px_rgb(59_26_18/0.5)] ring-1 ring-(--lm-gold)"
                  />
                )}
                <ul className="min-w-0 space-y-1.5">
                  {card && (
                    <li className="font-bold leading-tight">{card.name}</li>
                  )}
                  {others.map((item) => (
                    <li key={item.id}>
                      <ItemTag item={item} size="sm" />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-2">
                <Shot file={b.shot} alt={`ข้อมูล Thanatos โหมด ${b.mode}`} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
