import { AlertTriangle, Check, Ticket } from "lucide-react";
import { stepPins, type QuestStep } from "@/data/lumina";
import MonsterCard from "@/components/MonsterCard/MonsterCard";
import Minimap from "./Minimap";
import { Coords, ItemTag, Shot, View3dButton, num } from "./parts";
import type { View3d } from "./Map3dDialog";

/** One step of the main quest on the gold thread: who, where, what to bring, what it gives, and a tick for "done".
    A finished step folds to its head line; the first one not done is drawn strongest. */
export default function StepCard({
  step,
  index,
  done,
  next,
  last,
  onToggle,
  onView3d,
}: {
  step: QuestStep;
  index: number;
  done: boolean;
  /** the first step not yet done */
  next: boolean;
  /** the last step of its chapter: the thread stops at its node */
  last: boolean;
  onToggle: () => void;
  /** opens a map in 3D */
  onView3d: (view: View3d) => void;
}) {
  const at = step.at;
  return (
    <li
      id={`step-${step.id}`}
      className="relative grid scroll-mt-24 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 sm:gap-x-4"
    >
      {/* The thread and its node */}
      {!last && (
        <span
          aria-hidden
          className="absolute bottom-0 left-[1.25rem] top-10 w-0.5 -translate-x-1/2 bg-(--lm-gold)/60"
        />
      )}
      <span
        aria-hidden
        className={`relative z-[1] flex h-10 w-10 items-center justify-center rounded-full border-2 font-serif text-lg font-bold transition-colors duration-300 ${
          done
            ? "border-(--lm-gold) bg-(--lm-gold) text-[#3b1a12]"
            : next
              ? "border-(--lm-hero-gold) bg-(--lm-hero) text-(--lm-hero-gold) shadow-[0_0_0_4px_color-mix(in_oklab,var(--lm-gold)_35%,transparent)]"
              : "border-(--lm-gold) bg-(--lm-paper) text-(--lm-gold-ink)"
        }`}
      >
        {done ? <Check className="h-5 w-5" strokeWidth={3} /> : index + 1}
      </span>

      <article
        className={`mb-4 rounded-2xl border bg-(--lm-paper) text-(--lm-ink) transition-[border-color,box-shadow,opacity] duration-300 ${
          next
            ? "border-(--lm-maroon) shadow-lg"
            : "border-(--lm-line) shadow-sm"
        } ${done ? "opacity-70" : ""}`}
      >
        <header className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold leading-snug">
              <span className="sr-only">ขั้น {index + 1}: </span>
              {step.npc}
              {next && (
                <span className="ml-2 rounded-full bg-(--lm-maroon) px-2 py-0.5 align-middle text-[11px] font-bold text-(--lm-on-maroon)">
                  ขั้นต่อไป
                </span>
              )}
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-(--lm-muted)">
              <span>{step.map.name}</span>
              {step.at && <Coords at={step.at} />}
              {/* where the quest is taken, in 3D; not until the NPC's cell is known */}
              {at && (
                <View3dButton
                  map={step.map}
                  onOpen={() =>
                    onView3d({
                      title: `ขั้น ${index + 1} · ${step.npc}`,
                      map: step.map,
                      pins: stepPins(step, index + 1),
                    })
                  }
                />
              )}
            </p>
          </div>
          <label
            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold transition-colors ${
              done
                ? "border-(--lm-gold) bg-(--lm-gold)/20 text-(--lm-gold-ink)"
                : "border-(--lm-line) text-(--lm-muted) hover:border-(--lm-gold)"
            } has-focus-visible:outline-2 has-focus-visible:outline-(--lm-gold)`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={done}
              onChange={onToggle}
              aria-label={`ขั้น ${index + 1} ${step.npc} ทำแล้ว`}
            />
            <span
              aria-hidden
              className={`flex h-4 w-4 items-center justify-center rounded border-2 ${done ? "border-(--lm-gold-ink) bg-(--lm-gold-ink) text-(--lm-paper)" : "border-current"}`}
            >
              {done && <Check className="h-3 w-3" strokeWidth={4} />}
            </span>
            ทำแล้ว
          </label>
        </header>

        {!done && (
          <div className="space-y-3 border-t border-(--lm-line) px-4 py-3 text-sm">
            {step.stops && (
              <ol className="space-y-1.5">
                {step.stops.map((stop, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-center gap-x-2 gap-y-1"
                  >
                    <span className="rounded-full bg-(--lm-cream) px-2 py-0.5 text-xs font-bold text-(--lm-gold-ink) ring-1 ring-(--lm-line)">
                      {index + 1}.{i + 1}
                    </span>
                    <b>{stop.npc}</b>
                    <Coords at={stop.at} />
                    <span className="basis-full pl-1 sm:basis-auto">
                      {stop.todo}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {step.todo.length > 0 && (
              <ul className="space-y-1">
                {step.todo.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span
                      aria-hidden
                      className="mt-[0.55em] h-1 w-1 shrink-0 rotate-45 bg-(--lm-gold)"
                    />
                    {line}
                  </li>
                ))}
              </ul>
            )}

            {step.bring && (
              <div className="flex gap-3 rounded-xl bg-(--lm-cream) p-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <ItemTag item={step.bring.item} count={step.bring.count} />
                  {step.hunt && (
                    <>
                      <p>
                        <span className="text-(--lm-muted)">ไปเก็บที่ </span>
                        <b>{step.hunt.map.name}</b>{" "}
                        <View3dButton
                          map={step.hunt.map}
                          onOpen={() =>
                            step.hunt &&
                            onView3d({
                              title: `ขั้น ${index + 1} · ที่เก็บ ${step.bring?.item.name ?? ""}`,
                              map: step.hunt.map,
                            })
                          }
                        />{" "}
                        {step.hunt.monster ? (
                          <span>· ดรอปจาก {step.hunt.monster}</span>
                        ) : (
                          <span className="text-(--lm-muted)">
                            (ตามแผนที่ของตั๋ว)
                          </span>
                        )}
                      </p>
                      <p className="flex flex-wrap items-center gap-2">
                        <Ticket
                          className="h-4 w-4 text-(--lm-gold-ink)"
                          aria-hidden
                        />
                        <span className="text-(--lm-muted)">ได้ตั๋ววาร์ป</span>
                        <ItemTag item={step.hunt.ticket} size="sm" />
                      </p>
                    </>
                  )}
                </div>
                {step.hunt && (
                  <Minimap
                    map={step.hunt.map}
                    className="w-16 self-start sm:w-24"
                  />
                )}
              </div>
            )}

            {step.hunt?.mob && (
              <div className="max-w-xs">
                <MonsterCard
                  monster={step.hunt.mob}
                  group={`ดรอป ${step.bring?.item.name ?? ""}`}
                  pixelated
                />
              </div>
            )}

            {step.warn && (
              <p className="flex gap-2 rounded-xl border border-(--lm-maroon)/40 bg-(--lm-maroon)/10 p-2.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-(--lm-maroon)"
                  aria-hidden
                />
                {step.warn}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              {step.reward ? (
                <p className="font-bold text-(--lm-gold-ink)">
                  <span className="font-normal text-(--lm-muted)">รางวัล </span>
                  EXP {num(step.reward.exp)} · Job {num(step.reward.job)}
                </p>
              ) : (
                <span />
              )}
              {step.shot && <Shot file={step.shot.file} alt={step.shot.alt} />}
            </div>
          </div>
        )}
      </article>
    </li>
  );
}
