import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SPIRIT_MVPS } from "@/data/awakening";
import MonstersDb from "@/services/mosters/mostersDb";

const all = MonstersDb();
/** Each MVP with the name the MVP Hunter lists it under (some carry a second name, such as "Garm / Hatii"), or none
    when the MVP Hunter has no Spawn map for it. */
const MVPS = SPIRIT_MVPS.map((m) => {
  const monster = all.find((x) => x.id === m.id);
  return { ...m, image: monster?.image, listed: monster?.mapspawn?.length ? monster.name : undefined };
});

/** The Stone of Spirit part: the MVP the game gave the player opens the MVP Hunter already searching for it, where
    its Spawn maps, Route and Respawn timer are. */
export default function SpiritHunt() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-base-content/70">
        กดที่ MVP ที่เกมสุ่มให้ จะเปิดหน้า MVP Hunter พร้อมค้นหาตัวนั้น ดูแผนที่เกิด เส้นทาง และจับเวลาได้เลย
      </p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8" aria-label="MVP ที่เกมอาจสุ่มให้">
        {MVPS.map((m) => {
          const face = (
            <>
              <span className="flex h-14 w-14 items-center justify-center">
                {m.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                )}
              </span>
              <span className="text-xs font-bold leading-tight text-base-content">{m.name}</span>
            </>
          );
          return (
            <li key={m.id}>
              {m.listed ? (
                <Link
                  href={`/mvp?q=${encodeURIComponent(m.listed)}`}
                  prefetch={false}
                  className="group relative flex h-full flex-col items-center gap-1 rounded-xl border-2 border-transparent bg-base-200 p-2 text-center transition-colors hover:border-primary focus-visible:border-primary focus-visible:outline-none"
                >
                  {face}
                  <ArrowUpRight
                    aria-hidden
                    className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-base-content/40 transition-colors group-hover:text-primary"
                  />
                </Link>
              ) : (
                <div
                  className="flex h-full flex-col items-center gap-1 rounded-xl bg-base-200 p-2 text-center opacity-60"
                  title="MVP Hunter ยังไม่มีแผนที่เกิดของตัวนี้"
                >
                  {face}
                  <span className="text-[10px] text-base-content/70">ยังไม่มีใน MVP Hunter</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
