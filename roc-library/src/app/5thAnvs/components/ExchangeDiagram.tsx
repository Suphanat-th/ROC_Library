import { ArrowRight, Plus } from "lucide-react";
import PrizeImage from "@/components/ScrollRoller/PrizeImage";
import { REWARD_BATCHES, type RewardBatchId } from "@/services/anniversary/anniversaryService";

const ART = "/assets/images/anvs/landing";
const ITEM = (id: string) => `/assets/images/anvs/baphomet/${id}.bmp`;

/** One line of the picture: which batches it covers, and a few of their rewards as the example. */
const ROWS: { batch: RewardBatchId; label: string; sub: string; examples: string[] }[] = [
  {
    batch: "phase2",
    label: "Phase 1 · Phase 2",
    sub: "Baphomet และ Moonlight",
    examples: ["18202", "13348", "500080"],
  },
  {
    batch: "gacha",
    label: "Gacha Event",
    sub: "Baphomet เท่านั้น",
    examples: ["410250", "480195", "470281"],
  },
];

const fmt = (n: number) => n.toLocaleString("en-US");

/** The picture of the exchange: Gacha Ticket + Zeny turns into one reward. Prices come from the batches, not typed here. */
export default function ExchangeDiagram() {
  return (
    <section aria-label="วิธีแลกของรางวัล" className="space-y-3">
      <h3 className="text-lg font-extrabold">แลกยังไง</h3>
      <ul className="space-y-3">
        {ROWS.map(({ batch, label, sub, examples }) => {
          const { cost } = REWARD_BATCHES.find((b) => b.id === batch)!;
          return (
            <li
              key={batch}
              className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border-2 border-(--anv-orange)/40 bg-base-100 p-4 shadow"
            >
              <p className="w-full leading-tight sm:w-40">
                <span className="block text-lg font-black">{label}</span>
                <span className="block text-sm text-base-content/70">{sub}</span>
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="flex flex-col items-center">
                  <span className="flex -space-x-6">
                    {Array.from({ length: cost.gachaTickets }, (_, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={`${ART}/ticket.svg`}
                        alt=""
                        aria-hidden
                        className="h-14 w-14 drop-shadow"
                      />
                    ))}
                  </span>
                  <span className="text-sm font-bold">Gacha Ticket ×{cost.gachaTickets}</span>
                </span>

                <Plus aria-hidden className="h-6 w-6 shrink-0 opacity-60" />

                <span className="flex flex-col items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${ART}/coin.svg`} alt="" aria-hidden className="h-14 w-14 drop-shadow" />
                  <span className="text-sm font-bold">{fmt(cost.zeny)} Zeny</span>
                </span>

                <ArrowRight aria-hidden className="h-8 w-8 shrink-0 text-(--anv-orange)" />

                <span className="flex flex-col items-center">
                  <span className="flex -space-x-3">
                    {examples.map((id) => (
                      <span
                        key={id}
                        className="flex h-14 w-14 items-center justify-center rounded-xl bg-linear-to-br from-(--anv-orange) to-(--anv-cream) shadow"
                      >
                        <PrizeImage src={ITEM(id)} size={40} />
                      </span>
                    ))}
                  </span>
                  <span className="text-sm font-bold">ไอเท็ม 1 ชิ้น / ครั้ง</span>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
