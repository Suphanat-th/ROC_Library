/* The Refine simulator's tables (see GLOSSARY: Refine level, Refine material, Event rate, Refine fee).
   Rates are taken from the ROC refine event poster of 1-15 July 2569 (2026): each cell there holds the usual chance
   and the Event rate beside it. Hand-maintained: when a new refine event is announced, add its dates to
   REFINE_EVENTS (and change EVENT_RATES if its table differs). */

import type { OptionSetId } from "./bpOptions";

export type Equipment = "armor" | "w1" | "w2" | "w3" | "w4";

export const EQUIPMENT: { id: Equipment; name: string }[] = [
  { id: "armor", name: "Armor" },
  { id: "w1", name: "Weapon Lv.1" },
  { id: "w2", name: "Weapon Lv.2" },
  { id: "w3", name: "Weapon Lv.3" },
  { id: "w4", name: "Weapon Lv.4" },
];

/** The kinds of Refine material. `ore` and `hi` share the ordinary table; `enriched` and `hd` the Enriched/HD one. */
export type MaterialKind = "ore" | "hi" | "enriched" | "hd";

export const MATERIAL_KINDS: MaterialKind[] = ["ore", "hi", "enriched", "hd"];

/** What a Fail does with each kind: a Break (the equipment is destroyed) or a Downgrade (one Refine level lower). */
export const FAIL_OF: Record<MaterialKind, "break" | "downgrade"> = {
  ore: "break",
  hi: "downgrade",
  enriched: "break",
  hd: "downgrade",
};

/** The material's name for a weapon and for armor (Carnium refines weapons, Bradium armor). */
const NAMES: Record<MaterialKind, { weapon: string; armor: string }> = {
  ore: { weapon: "Oridecon", armor: "Elunium" },
  hi: { weapon: "HI Oridecon", armor: "HI Elunium" },
  enriched: { weapon: "Enriched Oridecon", armor: "Enriched Elunium" },
  hd: { weapon: "HD Carnium", armor: "HD Bradium" },
};

export const materialName = (kind: MaterialKind, equipment: Equipment) => NAMES[kind][equipment === "armor" ? "armor" : "weapon"];

/** Item ids in the game (pictures in public/assets/images/refine/items/, made by scripts/extract-refine.mjs). */
const ITEM_IDS: Record<MaterialKind, { weapon: number; armor: number }> = {
  ore: { weapon: 984, armor: 985 },
  hi: { weapon: 6240, armor: 6241 },
  enriched: { weapon: 7620, armor: 7619 },
  hd: { weapon: 6225, armor: 6226 },
};

export const materialId = (kind: MaterialKind, equipment: Equipment) => ITEM_IDS[kind][equipment === "armor" ? "armor" : "weapon"];

/** The game's picture of an item: `big` is its 75 x 100 collection picture, otherwise its 24 x 24 icon. */
export const itemPicture = (id: number, big = false) => `/assets/images/refine/items/${id}${big ? "" : "-icon"}.${big ? "webp" : "png"}`;

/* The Blacksmith Blessing (see GLOSSARY): kept Fails, usable on attempts from +7 to +13, more of them the higher. */
export const BLESSING_ID = 6635;
export const BLESSING_NAME = "Blacksmith Blessing";
export const BLESSING_MIN = 7;
export const BLESSING_MAX = 13;
/** Blessings spent on one attempt from +n (the game's own tooltip). */
const BLESSING_COST: Record<number, number> = { 7: 1, 8: 2, 9: 4, 10: 7, 11: 11, 12: 16, 13: 22 };
export const blessingCost = (from: number) => BLESSING_COST[from] ?? 0;

export const MAX_LEVEL = 15;

/* Row n is the chance (in %) of going from +n-1 to +n, columns Armor, Weapon Lv.1-4. */
type Table = readonly (readonly [number, number, number, number, number])[];

const ORDINARY: Table = [
  [80, 95, 95, 85, 80],
  [80, 95, 95, 85, 80],
  [80, 95, 95, 85, 80],
  [80, 95, 95, 85, 80],
  [40, 95, 95, 85, 40],
  [30, 90, 90, 40, 30],
  [30, 90, 55, 30, 30],
  [15, 75, 40, 25, 15],
  [15, 50, 36, 18, 15],
  [2, 25, 13, 10, 2],
  [6, 6, 6, 6, 6],
  [6, 6, 6, 6, 6],
  [6, 6, 6, 6, 6],
  [6, 6, 6, 6, 6],
  [5, 5, 5, 5, 5],
];

const ORDINARY_EVENT: Table = [
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [48, 100, 100, 100, 48],
  [36, 100, 100, 48, 36],
  [36, 100, 66, 36, 36],
  [18, 90, 48, 30, 18],
  [18, 60, 45, 22, 18],
  [3, 30, 16, 12, 3],
  [6, 6, 6, 6, 6],
  [6, 6, 6, 6, 6],
  [6, 6, 6, 6, 6],
  [6, 6, 6, 6, 6],
  [5, 5, 5, 5, 5],
];

const ENRICHED: Table = [
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [80, 100, 100, 100, 80],
  [50, 100, 100, 70, 50],
  [40, 100, 70, 50, 40],
  [20, 80, 60, 40, 20],
  [20, 60, 40, 40, 20],
  [10, 40, 30, 20, 10],
  [8, 18, 18, 18, 8],
  [8, 18, 18, 18, 8],
  [8, 18, 18, 18, 8],
  [8, 18, 18, 18, 8],
  [7, 18, 18, 18, 7],
];

const ENRICHED_EVENT: Table = [
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [60, 100, 100, 80, 60],
  [48, 100, 80, 60, 48],
  [24, 100, 72, 48, 24],
  [24, 72, 48, 48, 24],
  [24, 48, 36, 24, 24],
  [24, 24, 24, 24, 24],
  [24, 24, 24, 24, 24],
  [24, 24, 24, 24, 24],
  [24, 24, 24, 24, 24],
  [8, 24, 24, 24, 8],
];

const COLUMN: Record<Equipment, number> = { armor: 0, w1: 1, w2: 2, w3: 3, w4: 4 };

/** The chance (0-1) that one Refine attempt from +`from` reaches +`from + 1`. */
export function successRate(equipment: Equipment, kind: MaterialKind, from: number, event: boolean): number {
  const ordinary = kind === "ore" || kind === "hi";
  const table = ordinary ? (event ? ORDINARY_EVENT : ORDINARY) : event ? ENRICHED_EVENT : ENRICHED;
  return table[from][COLUMN[equipment]] / 100;
}

/** The game's usual Refine fee per attempt, in Zeny; the player can change it. */
export const DEFAULT_FEES: Record<Equipment, number> = { armor: 2000, w1: 50, w2: 200, w3: 5000, w4: 20000 };

/** Refine events whose Event rate the simulator turns on by itself. Times are Thailand time (+07:00). */
export const REFINE_EVENTS: { name: string; from: Date; to: Date }[] = [
  { name: "กิจกรรมตีบวกหรรษา", from: new Date("2026-07-01T12:00:00+07:00"), to: new Date("2026-07-15T05:59:00+07:00") },
  { name: "5th Anniversary Refine Item", from: new Date("2026-12-02T12:00:00+07:00"), to: new Date("2026-12-09T05:59:00+07:00") },
];

/** What the page calls the refine event. */
export const EVENT_NAME = "กิจกรรมตีบวกหรรษา";

/** The event running at `now`, if any. */
export const eventAt = (now: Date) => REFINE_EVENTS.find((e) => e.from <= now && now <= e.to);

/* BP equipment (GLOSSARY: BP equipment, BP type, Mysterious Medal, Refine floor): Battle Pass gear refined only at the
   event's own smith, from the Shadowed Dream Battle Pass poster (servers Baphomet and Moonlight). A Fail is a Downgrade
   that never goes under a Refine floor; there is no Break and no Blessing. God Furnace and God Hammer (GLOSSARY) are
   the BP smith's own items: a Furnace keeps a Fail Protected, a Hammer gives the step its God Hammer chance. */

export const MEDAL_ID = 805;
export const MEDAL_NAME = "Mysterious Medal";

/** The Battle Pass God Furnace and God Hammer (the Chrono Pass and 5th Anniversary ones are other items). */
export const FURNACE_ID = 1002796;
export const FURNACE_NAME = "God Furnace";
export const HAMMER_ID = 1002797;
export const HAMMER_NAME = "God Hammer";

/** One step of a BP table: the attempt from +n to +n+1. */
export interface BpStep {
  medals: number;
  /** Zeny the event smith takes for the attempt (fixed by the table). */
  zeny: number;
  rate: number;
  /** The chance with a God Hammer: the poster's own total for the step (not worked out from `rate`). */
  hammerRate: number;
  /** God Furnaces that keep a Fail of this attempt (0 where a Fail cannot drop: the step starts at a Refine floor). */
  furnaces: number;
}

export interface BpTable {
  /** Row n is the attempt from +n to +n+1. */
  steps: BpStep[];
  /** Refine floors, low to high: a Fail never takes the equipment under the highest one it has reached. */
  floors: number[];
  /** Battle Pass levels the event asks for, as notes (the simulator does not check them). */
  bpLevels: { upTo: number; level: number }[];
}

const step = (medals: number, zeny: number, rate: number, hammerRate: number, furnaces: number): BpStep => ({
  medals,
  zeny,
  rate: rate / 100,
  hammerRate: hammerRate / 100,
  furnaces,
});

/** The Shadowed Dream Battle Pass table (Zodiac Boots, Infinity Boots, Shadow Weapon, Shadow Shield, Zodiac Manteau; the Infinity Shadows poster gives Infinity Boots the same). */
const SHADOWED_DREAM: BpTable = {
  steps: [
    step(10, 100_000, 96, 100, 0),
    step(15, 100_000, 96, 100, 1),
    step(20, 100_000, 96, 100, 1),
    step(25, 100_000, 96, 100, 1),
    step(35, 100_000, 70, 80, 0),
    step(45, 200_000, 60, 70, 1),
    step(55, 200_000, 50, 60, 1),
    step(75, 200_000, 30, 40, 0),
    step(95, 200_000, 30, 40, 1),
    step(115, 200_000, 25, 35, 1),
    step(155, 300_000, 25, 35, 0),
    step(195, 300_000, 20, 30, 2),
    step(250, 300_000, 20, 30, 2),
    step(250, 300_000, 14, 24, 3),
    step(250, 300_000, 14, 24, 3),
  ],
  floors: [4, 7, 10],
  bpLevels: [
    { upTo: 9, level: 300 },
    { upTo: 15, level: 600 },
  ],
};

export type BpType = "shadow-weapon" | "shadow-shield" | "zodiac-manteau" | "boots-zodiac" | "boots-infinity";

/** Each BP type, with its table, the item whose picture stands for it and the BP options that follow its refining
    (none for the Shadow types: their option box has no known chances, so they are only refined). The Ghost Palace
    poster gives the Zodiac Manteau the same refine table. */
export const BP_TYPES: { id: BpType; name: string; picture: number; table: BpTable; options: OptionSetId | null }[] = [
  { id: "boots-zodiac", name: "Zodiac Boots", picture: 470483, table: SHADOWED_DREAM, options: "boots" },
  { id: "boots-infinity", name: "Infinity Boots", picture: 470356, table: SHADOWED_DREAM, options: "infinity" },
  { id: "shadow-weapon", name: "Shadow Weapon", picture: 24019, table: SHADOWED_DREAM, options: null },
  { id: "shadow-shield", name: "Shadow Shield", picture: 24026, table: SHADOWED_DREAM, options: null },
  { id: "zodiac-manteau", name: "Zodiac Manteau", picture: 480892, table: SHADOWED_DREAM, options: "manteau" },
];

/** The BP types the page offers, in the order of its chooser; the first is chosen when the page opens. The intended order is
    Shadow Weapon, Shadow Shield, Infinity Boots, Zodiac Armor, Zodiac Manteau, Zodiac Boots: Zodiac Armor goes before the
    Manteau once its table is known. */
export const BP_SHOWN: BpType[] = ["shadow-weapon", "shadow-shield", "boots-infinity", "zodiac-manteau", "boots-zodiac"];

export const bpType = (id: BpType) => BP_TYPES.find((t) => t.id === id) ?? BP_TYPES[0];

/** Where a Fail from +`level` leaves BP equipment: one level down, never under the highest floor it has reached. */
export function bpFailTo(table: BpTable, level: number): number {
  const floor = Math.max(0, ...table.floors.filter((f) => f <= level));
  return Math.max(floor, level - 1);
}
