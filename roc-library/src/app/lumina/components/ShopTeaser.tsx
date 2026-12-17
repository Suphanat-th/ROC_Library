import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { ORRIVANE_FRAGMENT, type LuminaItem } from "@/data/lumina";
import { CROWNS, ESSENCE, JEWEL, PIECE } from "@/data/luminaShop";

/** What the shop turns Fragments into, in order: the chain a player climbs. */
const CHAIN: LuminaItem[] = [
  ORRIVANE_FRAGMENT,
  ESSENCE,
  PIECE,
  JEWEL,
  CROWNS[0].item,
];
const label = (item: LuminaItem) =>
  item === CROWNS[0].item ? "Crown" : item.name.replace(/^Orrivane /, "");

/** The Fragment-to-Crown chain as the game's item pictures, joined by small arrows. */
function Chain({ size }: { size: "sm" | "lg" }) {
  const tile = size === "lg" ? "h-16 w-13" : "h-11 w-9";
  return (
    <ol
      className="flex items-center gap-1 sm:gap-2"
      aria-label="Fragment ไปจนถึง Crown"
    >
      {CHAIN.map((item, i) => (
        <li key={item.id} className="flex items-center gap-1 sm:gap-2">
          {i > 0 && (
            <ChevronRight
              className="h-4 w-4 shrink-0 text-(--lm-gold)"
              aria-hidden
            />
          )}
          <span className="flex flex-col items-center gap-1">
            <span
              className={`flex ${tile} items-center justify-center rounded-lg bg-white p-0.5 ring-1 ring-(--lm-line) ${
                i === CHAIN.length - 1 ? "ring-2 ring-(--lm-gold)" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/assets/images/lumina/items/${item.picture ?? item.id}.png`}
                alt=""
                className="max-h-full max-w-full object-contain"
              />
            </span>
            {size === "lg" && (
              <span className="text-xs font-bold text-(--lm-muted)">
                {label(item)}
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

const BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-(--lm-maroon) px-4 py-2.5 font-bold text-(--lm-on-maroon) shadow transition-transform group-hover:-translate-y-0.5 group-hover:shadow-md";

/** A way into the Orrivane Shop page from the Episode guide: the whole card is the link, with a plain button
    saying so. `cover` sits on the maroon cover; `section` closes the page after the Daily quest. */
export default function ShopTeaser({ place }: { place: "cover" | "section" }) {
  if (place === "cover") {
    return (
      <Link
        href="/lumina/shop"
        prefetch={false}
        className="group block rounded-2xl bg-(--lm-paper) p-4 text-(--lm-ink) shadow-lg transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lm-hero-gold)"
      >
        <span className="block text-sm font-bold text-(--lm-muted)">
          หลังจบเควส · ร้านแลกของ
        </span>
        <span className="mt-1 block font-serif text-2xl font-bold italic text-(--lm-maroon)">
          Orrivane Shop
        </span>
        <span className="mt-3 block">
          <Chain size="sm" />
        </span>
        <span className={`${BUTTON} mt-4 w-full text-sm`}>
          เข้าไปดูว่าแลกอะไร ใช้เท่าไหร่
          <ArrowRight className="h-4 w-4" aria-hidden />
        </span>
      </Link>
    );
  }
  return (
    <Link
      href="/lumina/shop"
      prefetch={false}
      className="group grid gap-5 rounded-2xl border-2 border-(--lm-gold) bg-(--lm-paper) p-5 shadow-md transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lm-gold) sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
    >
      <span className="space-y-4">
        <span className="block text-lg leading-snug">
          เอา <b>Orrivane Fragment</b> จาก Daily และ Thanatos ไปแลกเป็น Essence,
          Piece, Jewel, Box จนถึง <b>Orrivane Crown</b> ทุกอาชีพ
          ร้านบอกว่าแต่ละอย่างใช้อะไรเท่าไหร่ ใช้กี่วัน และเทรดหรือเข้าคลังได้ไหม
        </span>
        <span className="block overflow-x-auto pb-1">
          <Chain size="lg" />
        </span>
      </span>
      <span className={`${BUTTON} px-6 py-3.5 text-base`}>
        เข้าไปดู Orrivane Shop
        <ArrowRight
          className="h-5 w-5 transition-transform group-hover:translate-x-1"
          aria-hidden
        />
      </span>
    </Link>
  );
}
