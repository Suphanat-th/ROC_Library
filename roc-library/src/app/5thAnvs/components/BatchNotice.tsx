import { REWARD_BATCHES, type RewardBatchId } from "@/services/anniversary/anniversaryService";
import { CoordinateText } from "./CoordinateLink";
import SourceRef from "./SourceRef";

const ART = "/assets/images/anvs/landing";
const PART2_SOURCE = "https://roc.gnjoy.in.th/event/all-server-5th-anniversary-ancient-weapon-set/";

/** What the page says above a Part 2 batch; Phase 1's own is the Exchange notes at the top. */
const TEXT: Partial<Record<RewardBatchId, { title: string; badges: string[]; note?: string }>> = {
  phase2: {
    title: "ของรางวัล Phase 2 · Ancient Weapon Set",
    badges: ["Baphomet & Moonlight", "เริ่ม 2 ธ.ค. 2026"],
    note: "ราคาเท่า Phase 1 แต่แลกที่ NPC คนละตัว (Phase 1 แลกที่ Dr.Time)",
  },
  gacha: {
    title: "5th Anniversary Gacha Event",
    badges: ["Baphomet เท่านั้น", "เริ่ม 2 ธ.ค. 2026"],
    note: "ราคาเป็น 2 เท่าของ Phase 1 และ Phase 2 · ตารางทางการมีเฉพาะอุปกรณ์ช่อง Middle, Garment และ Shoes",
  },
};

/** The cost and the NPC of a Part 2 batch (Phase 2 or the Gacha Event), shown above its rewards. */
export default function BatchNotice({ batch }: { batch: RewardBatchId }) {
  const text = TEXT[batch];
  const { cost } = REWARD_BATCHES.find((b) => b.id === batch)!;
  if (!text) return null;
  return (
    <section
      aria-label={text.title}
      className="space-y-3 rounded-2xl border-2 border-(--anv-orange)/40 bg-base-100 p-4"
    >
      <h3 className="flex flex-wrap items-center gap-2 text-lg font-extrabold">
        {text.title}
        {text.badges.map((b) => (
          <span key={b} className="rounded-full bg-(--anv-orange) px-3 py-0.5 text-sm text-(--anv-ink)">
            {b}
          </span>
        ))}
      </h3>

      <ul className="grid gap-3 sm:grid-cols-3">
        <li className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ART}/ticket.svg`} alt="" aria-hidden className="h-12 w-12 shrink-0" />
          <p className="leading-snug">
            <span className="block font-bold">[NFS] Gacha Ticket {cost.gachaTickets} ใบ</span>
            <span className="block text-sm text-base-content/70">ต่อการแลก 1 ครั้ง</span>
          </p>
        </li>
        <li className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ART}/coin.svg`} alt="" aria-hidden className="h-12 w-12 shrink-0" />
          <p className="leading-snug">
            <span className="block font-bold">{cost.zeny.toLocaleString("en-US")} Zeny</span>
            <span className="block text-sm text-base-content/70">ต่อการแลก 1 ครั้ง</span>
          </p>
        </li>
        <li className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ART}/castle.svg`} alt="" aria-hidden className="h-12 w-12 shrink-0" />
          <p className="leading-snug">
            <span className="block font-bold">NPC Young Man</span>
            <span className="block text-sm text-base-content/70">
              Invaded Prontera · <CoordinateText text="prt_q 144 177" />
            </span>
          </p>
        </li>
      </ul>

      {text.note && <p className="rounded-xl bg-base-200 px-3 py-2 text-sm">{text.note}</p>}
      <SourceRef href={PART2_SOURCE} title="5th Anniversary Item Set Part 2" />
    </section>
  );
}
