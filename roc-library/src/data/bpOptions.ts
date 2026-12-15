/* BP option (GLOSSARY: BP option, Option set, Option slot, Option roll, Option upgrade, Special option, Option reset,
   Option material, Enchant Stone, Gray Shard, Shattered Magic Stone): enchanting BP equipment at the event's Enchant
   Machine, from the events' tables. Each Option set lists its slots in the order they are filled; a slot must reach its
   highest level before the next one starts.
   - Zodiac Boots (Shadowed Dream) and Zodiac Manteau (Ghost Palace): slots 4 and 3 rolled (six options, levels 1-5),
     slot 2 the Special option Spirit of Knight (levels 1-5). They differ only in their material and sixth option.
   - Infinity Boots (Infinity Shadows SS4 for costs, Moonlight Battle Pass SS7 for chances): slot 4 one of six options
     the player chooses (levels 1-4), slot 3 rolled from six Special options (one level, and the roll itself can fail).
     Which Special option a roll gives is assumed equally likely. */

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

/** The Option material of a Zodiac Manteau, priced as itself. */
export const SHARD_ID = 6672;
export const SHARD_NAME = "Gray Shard";

/** The Option material of Infinity Boots, priced as itself. */
export const SHATTERED_ID = 6905;
export const SHATTERED_NAME = "Shattered Magic Stone";

export type OptionSlot = 4 | 3 | 2;
export type RolledSlot = 4 | 3;

/** The highest level any slot goes to (Zodiac); a set's slots may stop lower. */
export const MAX_OPTION_LEVEL = 5;

const same = (icon: number, n: number) => Array.from({ length: n }, () => icon);

/**
 * Every option a roll can give, what it is called at each level and the game item whose icon stands for it at that
 * level. `title` is its name in the plan when it is not its level 1 name without the number.
 */
export const OPTION_KINDS = [
  // Zodiac Boots and Zodiac Manteau (levels 1-5)
  { id: "archer", icons: same(4832, 5), names: ["Expert Archer 1", "Expert Archer 2", "Expert Archer 3", "Expert Archer 4", "Expert Archer 5"] },
  {
    id: "fighting",
    icons: same(4811, 5),
    names: ["Fighting Spirit 1", "Fighting Spirit 2", "Fighting Spirit 3", "Fighting Spirit 4", "Fighting Spirit 5"],
  },
  {
    id: "magician",
    icons: same(311389, 5),
    names: ["Expert Magician 1", "Expert Magician 2", "Expert Magician 3", "Expert Magician 4", "Expert Magician 5"],
  },
  { id: "spell", icons: same(4815, 5), names: ["Spell 1", "Spell 2", "Spell 3", "Spell 4", "Spell 5"] },
  {
    id: "delay",
    icons: [4869, 4869, 4869, 4869, 4807],
    names: ["Attack Delay 1", "Attack Delay 2", "Attack Delay 3", "Attack Delay 4", "ASPD+1"],
  },
  { id: "critical", icons: same(4863, 5), names: ["Critical 1", "Fatal 1", "Fatal 2", "Fatal 3", "Fatal 4"] },
  {
    id: "luk",
    title: "LUK+1 (Skill Delay)",
    // Levels 3-5 are Post-Skill Delay, with that option's own icon.
    icons: [4750, 4750, 4948, 4949, 4950],
    names: ["LUK+1", "Luck2", "Post-Skill Delay Level 1", "Post-Skill Delay Level 2", "Post-Skill Delay Level 3"],
  },
  // Infinity Boots, slot 4 (levels 1-4: named as the Moonlight poster names them, with the game item's effect)
  {
    id: "inf-fighting",
    title: "Fighting Spirit",
    icons: [4810, 4809, 4808, 4820],
    names: ["Fighting Spirit 2 (ATK+9)", "Fighting Spirit 3 (ATK+12)", "Fighting Spirit 4 (ATK+15)", "Fighting Spirit 5 (ATK+18)"],
  },
  {
    id: "inf-archer",
    title: "Expert Archer",
    icons: [4835, 4836, 4837, 4838],
    names: ["Expert Archer 4 (ไกล 8%)", "Expert Archer 5 (ไกล 10%)", "Expert Archer 6 (ไกล 12%)", "Expert Archer 7 (ไกล 14%)"],
  },
  {
    id: "inf-spell",
    title: "Spell",
    icons: [4827, 4828, 4829, 4830],
    names: ["Spell 6 (MATK+21)", "Spell 7 (MATK+24)", "Spell 8 (MATK+27)", "Spell 9 (MATK+30)"],
  },
  { id: "inf-vitality", title: "Vitality", icons: [4867, 4868, 4900, 4900], names: ["MHP3 (MHP+3%)", "MHP4 (MHP+4%)", "MHP5 (MHP+5%)", "MHP15 (MHP+15%)"] },
  {
    id: "inf-aspd",
    title: "ASPD",
    icons: [4873, 4881, 4807, 4842],
    names: ["Attack Delay 3 (ASPD+8%)", "Attack Delay 4 (ASPD+10%)", "Attack Speed 1 (ASPD+1)", "Attack Speed 2 (ASPD+2)"],
  },
  {
    id: "inf-lucky",
    title: "Lucky",
    icons: [4863, 4864, 4865, 4866],
    names: ["Fatal 1 (Crit Dmg +4%, CRI+1)", "Fatal 2 (Crit Dmg +6%, CRI+2)", "Fatal 3 (Crit Dmg +8%, CRI+3)", "Fatal 4 (Crit Dmg +10%, CRI+4)"],
  },
  // Infinity Boots, slot 3: the Special options (one level)
  { id: "sp-bear", icons: [4875], names: ["Bear's Power"], note: "โดนตีกายภาพ มีโอกาส STR +99 5 วิ (เสีย HP 250/วิ)" },
  { id: "sp-muscle", icons: [4878], names: ["Muscle Fool"], note: "โดนตีกายภาพ มีโอกาส DEF +500 5 วิ (ATK/MATK ลด 50%)" },
  { id: "sp-hawk", icons: [4879], names: ["Hawkeye"], note: "ตีกายภาพ มีโอกาส DEX +99 5 วิ (เสีย SP 50/วิ)" },
  { id: "sp-runaway", icons: [4876], names: ["Runaway Magic"], note: "ตีเวท มีโอกาส INT +99 10 วิ (เสีย SP 100/วิ)" },
  { id: "sp-luckyday", icons: [4880], names: ["Lucky Day"], note: "ตีหรือโดนตี มีโอกาส LUK +99 5 วิ" },
  { id: "sp-light", icons: [4877], names: ["Speed of Light"], note: "ตีกายภาพ มีโอกาส ASPD +100%, Perfect Dodge +50 5 วิ" },
] as const;

export type OptionKind = (typeof OPTION_KINDS)[number]["id"];

const kindOf = (kind: OptionKind) => OPTION_KINDS.find((k) => k.id === kind)!;

export const optionName = (kind: OptionKind, level: number) => {
  const names = kindOf(kind).names;
  return names[Math.min(level, names.length) - 1];
};

/** The item whose icon stands for an option at a level (1 when the level does not matter). */
export const optionIconId = (kind: OptionKind, level = 1) => {
  const icons = kindOf(kind).icons;
  return icons[Math.min(Math.max(level, 1), icons.length) - 1];
};

/** What a Special option of Infinity Boots does, in short (none for other options). */
export const optionNote = (kind: OptionKind) => {
  const k = kindOf(kind);
  return "note" in k ? k.note : null;
};

/** The base name of an option (its level 1 name without the number, or the event's own name for it). */
export const optionTitle = (kind: OptionKind) => {
  const k = kindOf(kind);
  return "title" in k ? k.title : k.names[0].replace(/ 1$/, "");
};

/** The Zodiac Special option's icon (Spirit of Knight Lv.1). */
export const SPECIAL_ICON = 312438;

/** Items that only an icon is taken from (they have no collection picture worth showing). */
export const OPTION_ICON_IDS = [...new Set(OPTION_KINDS.flatMap((k) => k.icons)), SPECIAL_ICON];

/** One Option roll or Option upgrade: what it takes and its chance. */
export interface OptionCost {
  /** Option material: Enchant Stones, Gray Shards or Shattered Magic Stones. */
  material: number;
  medals: number;
  zeny: number;
  rate: number;
}

const cost = (material: number, medals: number, zeny: number, rate: number): OptionCost => ({ material, medals, zeny, rate: rate / 100 });

/** A slot an Option roll fills, then raised level by level. */
export interface RolledRule {
  slot: RolledSlot;
  act: "rolled";
  kinds: readonly OptionKind[];
  /** The player chooses the option (the first step puts it on and never misses it); otherwise a roll draws one. */
  chosen: boolean;
  maxLevel: number;
  /** The roll (or, when `chosen`, putting the chosen option on): its `rate` is the chance it gives an option at all (Zodiac: always). */
  roll: OptionCost;
  /** Row n raises level n+1 to n+2. */
  upgrades: OptionCost[];
  /** Zeny of clearing the slot so it can be rolled again, and what the event calls it. */
  resetZeny: number;
  resetName: string;
}

/** The Zodiac slot 2: one fixed option raised level by level. */
export interface SpecialRule {
  slot: 2;
  act: "special";
  name: string;
  icon: number;
  /** Row n raises level n to n+1 (row 0 puts it on). */
  steps: OptionCost[];
  effects: string[];
  maxLevel: number;
}

export type SlotRule = RolledRule | SpecialRule;

export type OptionSetId = "boots" | "manteau" | "infinity";

/** What a BP type with options is enchanted with: its slots in order and its Option material. */
export interface OptionSet {
  id: OptionSetId;
  /** The equipment, in the plan's words ("ตอนนี้รองเท้ามี"). */
  holder: string;
  slots: SlotRule[];
  material: { item: number; name: string };
  /** The material is traded for `STONE_TRADE` Oridecon or Elunium, and counted and priced as that ore. */
  traded: boolean;
  /** What the Enchant Machine asks for (notes only; the simulator does not check the BP level). */
  needs: { refine: number; bpLevel: number | null };
  /** Numbers of this set the event did not give and the simulator assumes, in the plan's words. */
  assumption: string | null;
}

/* Zodiac (Shadowed Dream and Ghost Palace posters) */

const ZODIAC_ROLL = cost(10, 100, 2_000_000, 100);
/** From Zodiac Boots; a Manteau's are assumed the same (the Ghost Palace poster gives only the roll). */
const ZODIAC_UPGRADES: OptionCost[] = [
  cost(10, 100, 2_000_000, 85),
  cost(20, 200, 2_000_000, 75),
  cost(30, 300, 2_000_000, 65),
  cost(40, 400, 2_000_000, 55),
];
const zodiacSlot = (slot: RolledSlot, kinds: readonly OptionKind[], resetZeny: number): RolledRule => ({
  slot,
  act: "rolled",
  kinds,
  chosen: false,
  maxLevel: 5,
  roll: ZODIAC_ROLL,
  upgrades: ZODIAC_UPGRADES,
  resetZeny,
  resetName: `Reset ช่อง ${slot}`,
});
const SPIRIT_OF_KNIGHT: SpecialRule = {
  slot: 2,
  act: "special",
  name: "Spirit of Knight",
  icon: SPECIAL_ICON,
  steps: [
    cost(10, 200, 20_000_000, 100),
    cost(20, 300, 20_000_000, 85),
    cost(30, 400, 20_000_000, 75),
    cost(40, 500, 20_000_000, 65),
    cost(50, 600, 20_000_000, 55),
  ],
  effects: [
    "ATK +10, MATK +10",
    "ATK +20, MATK +20",
    "ATK +30, MATK +30",
    "ATK +50, MATK +50 · Damage ทุกเผ่า +5%",
    "ATK +60, MATK +60 · Damage ทุกเผ่า +7%",
  ],
  maxLevel: 5,
};
const zodiacSlots = (kinds: readonly OptionKind[]): SlotRule[] => [
  zodiacSlot(4, kinds, 5_000_000),
  zodiacSlot(3, kinds, 10_000_000),
  SPIRIT_OF_KNIGHT,
];

/* Infinity Boots (Moonlight Battle Pass SS7 poster, the same costs as Infinity Shadows SS4). */

const INFINITY_SLOT4: RolledRule = {
  slot: 4,
  act: "rolled",
  kinds: ["inf-fighting", "inf-archer", "inf-spell", "inf-vitality", "inf-aspd", "inf-lucky"],
  chosen: true,
  maxLevel: 4,
  // The poster says 110%: it always succeeds.
  roll: cost(100, 100, 2_000_000, 100),
  upgrades: [cost(150, 200, 2_000_000, 83), cost(200, 300, 2_000_000, 66), cost(250, 400, 2_000_000, 55)],
  // Only a reset of every slot clears slot 4 (needed only to change the option it holds).
  resetZeny: 5_000_000,
  resetName: "Reset ทั้งหมด",
};
const INFINITY_SLOT3: RolledRule = {
  slot: 3,
  act: "rolled",
  kinds: ["sp-bear", "sp-muscle", "sp-hawk", "sp-runaway", "sp-luckyday", "sp-light"],
  chosen: false,
  maxLevel: 1,
  // A failed roll leaves the slot as it was (empty).
  roll: cost(500, 500, 2_000_000, 47),
  upgrades: [],
  resetZeny: 20_000_000,
  resetName: "Reset ช่อง 3",
};

export const OPTION_SETS: Record<OptionSetId, OptionSet> = {
  boots: {
    id: "boots",
    holder: "รองเท้า",
    slots: zodiacSlots(["archer", "fighting", "magician", "spell", "delay", "critical"]),
    material: { item: STONE_ID, name: STONE_NAME },
    traded: true,
    needs: { refine: 9, bpLevel: 100 },
    assumption: null,
  },
  manteau: {
    id: "manteau",
    holder: "ผ้าคลุม",
    slots: zodiacSlots(["archer", "fighting", "magician", "spell", "delay", "luk"]),
    material: { item: SHARD_ID, name: SHARD_NAME },
    traded: false,
    needs: { refine: 9, bpLevel: 100 },
    assumption: "วัตถุดิบและโอกาสอัป Option ช่อง 4/3 ใช้ค่าเดียวกับ Zodiac Boots เพราะโปสเตอร์ไม่ได้บอก",
  },
  infinity: {
    id: "infinity",
    holder: "รองเท้า",
    slots: [INFINITY_SLOT4, INFINITY_SLOT3],
    material: { item: SHATTERED_ID, name: SHATTERED_NAME },
    traded: false,
    needs: { refine: 0, bpLevel: null },
    assumption: "สมมติว่าช่อง 3 สุ่มได้ Special แต่ละแบบเท่ากัน (1/6) เพราะโปสเตอร์ไม่ได้บอก",
  },
};

/** A set's rule for a slot (none when the set has no such slot). */
export const ruleOf = (set: OptionSet, slot: OptionSlot) => set.slots.find((r) => r.slot === slot);
