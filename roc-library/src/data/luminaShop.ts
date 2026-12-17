import { MAPS, ORRIVANE_FRAGMENT, type LuminaItem } from "@/data/lumina";

/* The Orrivane Shop of Project Lumina Episode 1 (see GLOSSARY), from the official page
   https://roc.gnjoy.in.th/event/lumina-shop-enchant/ (updated 17/12/2026; its trade table and the Orrivane Essence
   list are pictures there). Item ids and names are the game's own; each item's game text is kept in luminaShopItems.json, copied from
   that patch's PatchItemDB.json (replaced every patch); the poster calls the Whitesmith's Crown "Mastersmith", the game "Whitesmith". */

export const SHOP_SOURCE = "https://roc.gnjoy.in.th/event/lumina-shop-enchant/";

export const SHOP_NPC = {
  npc: "สมชาย",
  map: MAPS.ayothaya,
  at: { x: 157, y: 111 },
};

export const ESSENCE: LuminaItem = {
  id: 106548,
  name: "Orrivane Essence",
  icon: true,
};
export const PIECE: LuminaItem = {
  id: 106549,
  name: "Orrivane Piece",
  icon: true,
};
export const JEWEL: LuminaItem = {
  id: 1002793,
  name: "Orrivane Jewel",
  icon: true,
};
export const BOX: LuminaItem = { id: 106553, name: "Orrivane Box", icon: true };
/** got only from an Orrivane Essence, whose chances the event does not give */
export const COSTUME_CROWN: LuminaItem = {
  id: 401283,
  name: "Costume Orrivane Crown",
  icon: true,
  picture: 401265,
};

export interface Crown {
  item: LuminaItem;
  /** the job as the item's name gives it */
  job: string;
}

const crown = (id: number, job: string): Crown => ({
  item: {
    id,
    name: `Orrivane Crown (${job}) [1]`,
    icon: true,
    picture: 401265,
  },
  job,
});

/** Upper headgear, DEF 35, Base Lv 110, one slot; each wearable only by its own job. */
export const CROWNS: Crown[] = [
  crown(401265, "Lord Knight"),
  crown(401266, "Paladin"),
  crown(401267, "Whitesmith"),
  crown(401268, "Creator"),
  crown(401269, "Assassin Cross"),
  crown(401270, "Stalker"),
  crown(401271, "High Priest"),
  crown(401272, "Champion"),
  crown(401273, "High Wizard"),
  crown(401274, "Professor"),
  crown(401275, "Sniper"),
  crown(401276, "Clown & Gypsy"),
  crown(401279, "Rebelion"),
  crown(401280, "Kagerou & Oboro"),
  crown(401281, "Super Novice"),
];

/** What the Costume Crown gives, from its description. */
export const COSTUME_BONUS = "เพิ่มอัตรา Drop ไอเท็ม 3% · ใส่ได้ทุกอาชีพ";
/** What the Box does, from its description. */
export const BOX_NOTE =
  "ใส่ Orrivane Crown ลงไป มีโอกาสได้ขั้นอัพเกรดแบบสุ่ม +6 ถึง +11";

export interface Trade {
  get: LuminaItem;
  /** what the trade asks for, each with its count */
  give: { item: LuminaItem; count: number }[];
  note?: string;
}

/** The shop's trades, one Crown trade standing for all fifteen (each asks the same). */
export const TRADES: Trade[] = [
  { get: ESSENCE, give: [{ item: ORRIVANE_FRAGMENT, count: 100 }] },
  { get: PIECE, give: [{ item: ESSENCE, count: 5 }] },
  { get: JEWEL, give: [{ item: PIECE, count: 3 }] },
  { get: BOX, give: [{ item: JEWEL, count: 10 }], note: BOX_NOTE },
  {
    get: {
      id: 0,
      name: "Orrivane Crown (อาชีพที่เลือก) [1]",
      icon: true,
      picture: 401265,
    },
    give: [
      { item: JEWEL, count: 1 },
      { item: COSTUME_CROWN, count: 1 },
      { item: ESSENCE, count: 8 },
    ],
  },
];

/** A trade's cost in Orrivane Fragments, all the way down, and the items that cannot be made from Fragments
    (the Costume Crown), counted apart. */
export function fragmentCost(item: LuminaItem): {
  fragments: number;
  apart: { item: LuminaItem; count: number }[];
} {
  if (item.id === ORRIVANE_FRAGMENT.id) return { fragments: 1, apart: [] };
  const trade = TRADES.find((t) => t.get.id === item.id);
  if (!trade) return { fragments: 0, apart: [{ item, count: 1 }] };
  return costOf(trade);
}

export function costOf(trade: Trade) {
  let fragments = 0;
  const apart: { item: LuminaItem; count: number }[] = [];
  for (const { item, count } of trade.give) {
    const part = fragmentCost(item);
    fragments += part.fragments * count;
    for (const a of part.apart)
      apart.push({ item: a.item, count: a.count * count });
  }
  return { fragments, apart };
}

/** What opening an Orrivane Essence may give (one of them); the event gives no chances. */
export const ESSENCE_POOL: {
  item: LuminaItem;
  count: number;
  note?: string;
}[] = [
  {
    item: { id: 0, name: "Orrivane Crown [1]", icon: true, picture: 401265 },
    count: 1,
    note: `อาชีพใดอาชีพหนึ่งจาก ${CROWNS.length} อาชีพ (แยกเป็นรายการละอาชีพ)`,
  },
  { item: COSTUME_CROWN, count: 1 },
  { item: PIECE, count: 1 },
  { item: PIECE, count: 3 },
  { item: JEWEL, count: 1 },
];

/** Move rules (see GLOSSARY): what the game lets a player do with the item; null where the event shows no card. */
export interface MoveRules {
  drop: boolean | null;
  trade: boolean | null;
  storage: boolean | null;
  cart: boolean | null;
  sell: boolean | null;
  enchant: boolean | null;
}

const rules = (
  drop: boolean | null,
  trade: boolean | null,
  storage: boolean | null,
  cart: boolean | null,
  sell: boolean | null,
  enchant: boolean | null,
): MoveRules => ({ drop, trade, storage, cart, sell, enchant });

const UNKNOWN = rules(null, null, null, null, null, null);
/** every Orrivane Crown: only Storage */
export const CROWN_RULES = rules(false, false, true, false, false, false);

/** From the item cards on the event pages (the Fragment's from the Episode page); the Box has no card. */
const MOVE: Record<number, MoveRules> = {
  [ORRIVANE_FRAGMENT.id]: rules(false, false, false, false, false, false),
  [ESSENCE.id]: rules(false, false, false, false, false, false),
  [PIECE.id]: rules(true, true, true, true, true, false),
  [JEWEL.id]: rules(true, true, true, true, true, false),
  [COSTUME_CROWN.id]: rules(true, true, true, true, true, true),
};

export const moveRulesOf = (id: number): MoveRules =>
  MOVE[id] ?? (CROWNS.some((c) => c.item.id === id) ? CROWN_RULES : UNKNOWN);

/** The items with an Item card on the page, in the order of the trades. */
export const CARD_ITEMS: LuminaItem[] = [
  ORRIVANE_FRAGMENT,
  ESSENCE,
  PIECE,
  JEWEL,
  BOX,
  COSTUME_CROWN,
];

/** Daily characters (see GLOSSARY) the player may set, and where the count is kept. */
export const MAX_CHARACTERS = 20;
export const CHARACTERS_KEY = "roc-lumina-shop-characters";

const movable = (item: LuminaItem) => {
  const r = moveRulesOf(item.id);
  return r.trade === true || r.storage === true;
};

/** What a trade asks of the character that makes it (`own` Fragments it must gather itself, as Fragments and
    Essence cannot leave it) and the movable parts any character can make and hand over (`units`, each the
    Fragments of one, such as a Piece's 500). Items that cannot be made from Fragments are left out. */
export function splitOf(trade: Trade): { own: number; units: number[] } {
  let own = 0;
  const units: number[] = [];
  const walk = (item: LuminaItem, count: number) => {
    if (item.id === ORRIVANE_FRAGMENT.id) {
      own += count;
      return;
    }
    const t = TRADES.find((x) => x.get.id === item.id);
    if (!t) return;
    // a movable item made only from what cannot move is the smallest part to hand over
    if (movable(item) && t.give.every((g) => !movable(g.item))) {
      for (let i = 0; i < count; i++) units.push(costOf(t).fragments);
      return;
    }
    for (const g of t.give) walk(g.item, g.count * count);
  };
  for (const g of trade.give) walk(g.item, g.count);
  return { own, units };
}

/** Days of Daily quests until a trade can be made, with `characters` Daily characters each gathering `perDay`
    Fragments: the maker gathers its own share plus what parts it can, the others make parts and hand them over. */
export function daysFor(trade: Trade, characters: number, perDay: number) {
  const { own, units } = splitOf(trade);
  const size = units[0] ?? 0;
  for (let d = 1; ; d++) {
    const gathered = perDay * d;
    if (gathered < own) continue;
    if (!size) return d;
    const made =
      Math.floor((gathered - own) / size) +
      (characters - 1) * Math.floor(gathered / size);
    if (made >= units.length) return d;
  }
}
