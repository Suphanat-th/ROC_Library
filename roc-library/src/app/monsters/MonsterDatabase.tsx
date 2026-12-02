"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Search, X } from "lucide-react";
import {
  NO_FILTERS,
  POSES,
  SORT_LABEL,
  buildMonsterList,
  filterMonsters,
  hasFilters,
  sortMonsters,
  toggled,
  type Effects,
  type MonsterEntry,
  type MonsterFilters,
  type MonsterSort,
  type Picture,
} from "@/utils/monsterFilter";
import { monsterDetails, monsterEffectTable } from "@/utils/monsterSprite";
import MonsterDetail from "./components/MonsterDetail";
import MonsterPicture from "./components/MonsterPicture";

/** How many cards the list shows at first, and how many more each press of "แสดงเพิ่ม" adds. */
const PAGE = 48;
/** Side of the picture on a card, in CSS pixels. */
const CARD_PICTURE = 80;

const SORTS: MonsterSort[] = ["id", "name"];
/** The Monster pose every picture starts on (Walk). */
const START_POSE = 1;
const PICTURES: { value: Picture; label: string }[] = [
  { value: "with", label: "มีภาพ" },
  { value: "without", label: "ไม่มีภาพ" },
];
const EFFECTS: { value: Effects; label: string }[] = [
  { value: "with", label: "มีเอฟเฟกต์" },
  { value: "without", label: "ไม่มีเอฟเฟกต์" },
];

/** True from Tailwind's lg breakpoint up, where the detail sits beside the list instead of over it. */
const WIDE = "(min-width: 1024px)";
function useWide() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

type Table = { state: "loading" } | { state: "failed" } | { state: "ready"; monsters: MonsterEntry[] };

export default function MonsterDatabase() {
  const [table, setTable] = useState<Table>({ state: "loading" });
  const [filters, setFilters] = useState<MonsterFilters>(NO_FILTERS);
  const [sort, setSort] = useState<MonsterSort>("id");
  const [shown, setShown] = useState(PAGE);
  const [pickedId, setPickedId] = useState<number | null>(null);
  // one Monster pose for the whole page; the direction belongs to the details only (the cards face the viewer)
  const [pose, setPose] = useState(START_POSE);
  const [direction, setDirection] = useState(0);
  const wide = useWide();

  useEffect(() => {
    Promise.all([monsterDetails(), monsterEffectTable()]).then(([details, files]) =>
      setTable(details ? { state: "ready", monsters: buildMonsterList(details, files) } : { state: "failed" }),
    );
  }, []);

  // a change of filter or sort starts the list again from its first 48
  const change = (next: Partial<MonsterFilters>) => {
    setFilters((current) => ({ ...current, ...next }));
    setShown(PAGE);
  };

  const monsters = table.state === "ready" ? table.monsters : [];
  const found = sortMonsters(filterMonsters(monsters, filters), sort);
  const picked = monsters.find((monster) => monster.id === pickedId) ?? null;

  return (
    <main className="mx-auto max-w-7xl px-4 pb-10 pt-4 text-base-content sm:px-6 lg:pt-8">
      <header className="mb-4">
        <h1 className="text-2xl font-bold sm:text-3xl">Monsters</h1>
        <p className="mt-1 text-sm text-base-content/70">มอนสเตอร์ตามตารางของเกม ชื่อที่เห็นมาจากรหัส Job ของเกม ไม่ใช่ชื่อในเกม</p>
      </header>

      {table.state === "loading" && (
        <p className="py-16 text-center text-sm text-base-content/70" aria-busy="true">
          กำลังโหลดรายชื่อมอนสเตอร์…
        </p>
      )}
      {table.state === "failed" && (
        <p className="py-16 text-center text-sm text-error">โหลดรายชื่อมอนสเตอร์ไม่ได้ ลองรีเฟรชหน้า</p>
      )}

      {table.state === "ready" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
          <section aria-label="รายการมอนสเตอร์" className="min-w-0 space-y-4">
            <div className="space-y-3 rounded-box border border-base-300 bg-base-100 p-3 sm:p-4">
              <label className="input input-bordered flex min-h-11 w-full items-center gap-2">
                <Search aria-hidden className="h-4 w-4 shrink-0 text-base-content/60" />
                <input
                  type="search"
                  value={filters.query}
                  onChange={(event) => change({ query: event.target.value })}
                  placeholder="ค้นหาชื่อ, ID, รหัส Job หรือชื่อไฟล์ Sprite"
                  aria-label="ค้นหามอนสเตอร์"
                  className="grow"
                />
              </label>

              <FilterGroup
                title="ภาพ"
                options={PICTURES}
                picked={filters.pictures}
                onToggle={(value) => change({ pictures: toggled(filters.pictures, value as Picture) })}
              />
              <FilterGroup
                title="เอฟเฟกต์"
                options={EFFECTS}
                picked={filters.effects}
                onToggle={(value) => change({ effects: toggled(filters.effects, value as Effects) })}
              />

              <FilterGroup
                title="ท่า"
                options={POSES.map(({ id, label }) => ({ value: String(id), label }))}
                picked={[String(pose)]}
                onToggle={(value) => setPose(Number(value))}
              />

              <div className="flex flex-wrap items-center gap-3 border-t border-base-300 pt-3">
                <label className="flex items-center gap-2 text-sm">
                  <span className="whitespace-nowrap text-base-content/70">เรียงตาม</span>
                  <select
                    className="select select-bordered select-sm min-h-10"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value as MonsterSort);
                      setShown(PAGE);
                    }}
                  >
                    {SORTS.map((id) => (
                      <option key={id} value={id}>
                        {SORT_LABEL[id]}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-sm text-base-content/70" aria-live="polite">
                  พบ {found.length.toLocaleString()} จาก {monsters.length.toLocaleString()} ตัว
                </p>
                {hasFilters(filters) && (
                  <button type="button" className="btn btn-ghost btn-sm ml-auto min-h-10" onClick={() => change(NO_FILTERS)}>
                    ล้างตัวกรอง
                  </button>
                )}
              </div>
            </div>

            {found.length === 0 ? (
              <div className="rounded-box border border-dashed border-base-300 p-8 text-center">
                <p className="font-semibold">ไม่พบมอนสเตอร์</p>
                <button type="button" className="btn btn-primary btn-sm mt-3 min-h-10" onClick={() => change(NO_FILTERS)}>
                  ล้างตัวกรอง
                </button>
              </div>
            ) : (
              <>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {found.slice(0, shown).map((monster) => (
                    <MonsterCard
                      key={monster.id}
                      monster={monster}
                      selected={monster.id === pickedId}
                      pose={pose}
                      onPick={() => setPickedId(monster.id)}
                    />
                  ))}
                </ul>
                {found.length > shown && (
                  <div className="text-center">
                    <button type="button" className="btn btn-outline min-h-11" onClick={() => setShown(shown + PAGE)}>
                      แสดงเพิ่ม ({(found.length - shown).toLocaleString()} ตัว)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {wide && (
            <aside
              aria-label="รายละเอียดมอนสเตอร์"
              className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-box border border-base-300 bg-base-100 p-4"
            >
              {picked ? (
                <MonsterDetail monster={picked} pose={pose} onPose={setPose} direction={direction} onDirection={setDirection} />
              ) : (
                <p className="py-10 text-center text-sm text-base-content/70">เลือกมอนสเตอร์จากรายการ</p>
              )}
            </aside>
          )}
        </div>
      )}

      {!wide && picked && (
        <FullScreenDetail onClose={() => setPickedId(null)}>
          <MonsterDetail monster={picked} pose={pose} onPose={setPose} direction={direction} onDirection={setDirection} />
        </FullScreenDetail>
      )}
    </main>
  );
}

interface FilterGroupProps {
  title: string;
  options: { value: string; label: string }[];
  picked: string[];
  onToggle: (value: string) => void;
}

/** One row of filter chips; any number can be on at once. */
function FilterGroup({ title, options, picked, onToggle }: FilterGroupProps) {
  return (
    <div role="group" aria-label={title} className="flex flex-wrap items-center gap-1.5">
      <span className="w-16 shrink-0 text-xs font-semibold text-base-content/60">{title}</span>
      {options.map(({ value, label }) => {
        const on = picked.includes(value);
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(value)}
            className={`btn btn-xs min-h-8 ${on ? "btn-primary" : "btn-outline border-base-300"}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

interface MonsterCardProps {
  monster: MonsterEntry;
  selected: boolean;
  /** The Monster pose the whole page plays. */
  pose: number;
  onPick: () => void;
}

/** One monster in the list: its sprite playing small, its name and ID. */
function MonsterCard({ monster, selected, pose, onPick }: MonsterCardProps) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onPick}
        className={`flex min-h-11 w-full flex-col items-center gap-1 rounded-box border bg-base-100 p-2 text-center transition-colors hover:border-primary ${
          selected ? "border-primary ring-2 ring-primary" : "border-base-300"
        }`}
      >
        <span className="flex w-full items-center justify-center overflow-hidden rounded-field bg-base-200">
          <MonsterPicture
            sprite={monster.sprite}
            size={monster.size}
            gif={monster.gif}
            effects={monster.effectFiles}
            pose={pose}
            direction={0}
            alt=""
            box={CARD_PICTURE}
            lazy
          />
        </span>
        <span className="w-full truncate text-sm font-semibold">{monster.name}</span>
        {monster.job && <span className="badge badge-ghost badge-sm tabular-nums">ID {monster.id}</span>}
      </button>
    </li>
  );
}

/** The detail over the whole screen on a phone; closes with its button or Esc. */
function FullScreenDetail({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="รายละเอียดมอนสเตอร์" className="fixed inset-0 z-50 overflow-y-auto bg-base-100">
      <div className="sticky top-0 z-10 flex justify-end border-b border-base-300 bg-base-100 p-2">
        <button ref={closeButton} type="button" className="btn btn-ghost min-h-11 gap-1" onClick={onClose}>
          <X aria-hidden className="h-5 w-5" /> ปิด
        </button>
      </div>
      <div className="mx-auto max-w-xl p-4">{children}</div>
    </div>
  );
}
