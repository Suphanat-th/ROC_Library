/* BP option (GLOSSARY: BP option, Option slot, Option roll, Option upgrade, Special option, Option reset, Enchant
   Stone): enchanting Boots Zodiac at the Shadowed Dream Enchant Machine (server Baphomet), from the event's tables.
   Slots go 4, then 3, then 2; a slot must reach level 5 before the next one starts. */

export const STONE_ID = 1003307;
export const STONE_NAME = "Enchant Stone (Battle Pass)";

/** One Enchant Stone is traded for this many Oridecon or Elunium, so the simulator counts the stones as that ore. */
export const STONE_TRADE = 50;
export type StoneOre = "ori" | "elu";
/** The ores a stone can be traded from, by the names their prices are kept under (the plain ores of refining). */
export const STONE_ORES: { id: StoneOre; item: number; name: string }[] = [
  { id: "ori", item: 984, name: "Oridecon" },
  { id: "elu", item: 985, name: "Elunium" },
];

/** The shoes that take BP options (for now only one BP type). */
export const OPTION_SHOES = "Boots Zodiac";

/** What the Enchant Machine asks for (notes only; the simulator does not check them). */
export const OPTION_NEEDS = { refine: 9, bpLevel: 100 };

export type OptionSlot = 4 | 3 | 2;
export const ROLLED_SLOTS = [4, 3] as const;
export type RolledSlot = (typeof ROLLED_SLOTS)[number];

export const MAX_OPTION_LEVEL = 5;

/**
 * The six options an Option roll can give, what each is called at levels 1-5, and the game item whose icon stands for
 * it (every level of an option shares one icon in the game; `lastIcon` is level 5's when it has its own).
 */
export const OPTION_KINDS = [
  { id: "archer", icon: 4832, names: ["Expert Archer 1", "Expert Archer 2", "Expert Archer 3", "Expert Archer 4", "Expert Archer 5"] },
  {
    id: "fighting",
    icon: 4811,
    names: ["Fighting Spirit 1", "Fighting Spirit 2", "Fighting Spirit 3", "Fighting Spirit 4", "Fighting Spirit 5"],
  },
  {
    id: "magician",
    icon: 311389,
    names: ["Expert Magician 1", "Expert Magician 2", "Expert Magician 3", "Expert Magician 4", "Expert Magician 5"],
  },
  { id: "spell", icon: 4815, names: ["Spell 1", "Spell 2", "Spell 3", "Spell 4", "Spell 5"] },
  { id: "delay", icon: 4869, lastIcon: 4807, names: ["Attack Delay 1", "Attack Delay 2", "Attack Delay 3", "Attack Delay 4", "ASPD+1"] },
  { id: "critical", icon: 4863, names: ["Critical 1", "Fatal 1", "Fatal 2", "Fatal 3", "Fatal 4"] },
] as const;

export type OptionKind = (typeof OPTION_KINDS)[number]["id"];

export const optionName = (kind: OptionKind, level: number) => OPTION_KINDS.find((k) => k.id === kind)!.names[level - 1];

/** The item whose icon stands for an option at a level (1 when the level does not matter). */
export const optionIconId = (kind: OptionKind, level = 1) => {
  const k = OPTION_KINDS.find((o) => o.id === kind)!;
  return level >= MAX_OPTION_LEVEL && "lastIcon" in k ? k.lastIcon : k.icon;
};

/** The Special option's icon (Spirit of Knight Lv.1). */
export const SPECIAL_ICON = 312438;

/** Items that only an icon is taken from (they have no collection picture worth showing). */
export const OPTION_ICON_IDS = [...OPTION_KINDS.flatMap((k) => ("lastIcon" in k ? [k.icon, k.lastIcon] : [k.icon])), SPECIAL_ICON];

/** The base name of an option (its level 1 name without the number). */
export const optionTitle = (kind: OptionKind) => optionName(kind, 1).replace(/ 1$/, "");

/** One Option roll or Option upgrade: what it takes and its chance. */
export interface OptionCost {
  stones: number;
  medals: number;
  zeny: number;
  rate: number;
}

const cost = (stones: number, medals: number, zeny: number, rate: number): OptionCost => ({ stones, medals, zeny, rate: rate / 100 });

/** An Option roll into slot 4 or 3 (the roll itself always succeeds). */
export const ROLL = cost(10, 100, 2_000_000, 100);

/** Option upgrades in slots 4 and 3: row n raises level n+1 to n+2. */
export const UPGRADES: OptionCost[] = [
  cost(10, 100, 2_000_000, 85),
  cost(20, 200, 2_000_000, 75),
  cost(30, 300, 2_000_000, 65),
  cost(40, 400, 2_000_000, 55),
];

/** Option reset, by slot. */
export const RESET_ZENY: Record<RolledSlot, number> = { 4: 5_000_000, 3: 10_000_000 };

/** The Special option of slot 2: row n raises level n to n+1 (row 0 puts it on). */
export const SPECIAL_NAME = "Spirit of Knight";
export const SPECIAL: OptionCost[] = [
  cost(10, 200, 20_000_000, 100),
  cost(20, 300, 20_000_000, 85),
  cost(30, 400, 20_000_000, 75),
  cost(40, 500, 20_000_000, 65),
  cost(50, 600, 20_000_000, 55),
];
export const SPECIAL_EFFECTS = [
  "ATK +10, MATK +10",
  "ATK +20, MATK +20",
  "ATK +30, MATK +30",
  "ATK +50, MATK +50 · Damage ทุกเผ่า +5%",
  "ATK +60, MATK +60 · Damage ทุกเผ่า +7%",
];
