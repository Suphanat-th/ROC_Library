import type { MonsterCardData } from "@/components/MonsterCard/MonsterCard";

/* Project Lumina Episode 1 (see GLOSSARY, Episode guide), from the official event page
   https://roc.gnjoy.in.th/event/project-lumina-episode-1/ (updated 17/12/2026) and its screenshots.
   Item ids and names are the game's own (PatchItemDB.json of that patch). */

export const LUMINA_SOURCE =
  "https://roc.gnjoy.in.th/event/project-lumina-episode-1/";
export const LUMINA_PROGRESS_KEY = "roc-lumina-progress";
export const MIN_LEVEL = 110;

/** A map with its size in cells, as MapLinks.json gives it, for placing a dot on its minimap. */
export interface LuminaMap {
  code: string;
  name: string;
  w: number;
  h: number;
  /** About what its 3D map downloads, with its models and pictures, once its files are in public/assets/map;
      missing while the site does not have the map yet */
  map3d?: string;
}

export const MAPS = {
  prontera: {
    code: "prontera",
    name: "Prontera",
    w: 312,
    h: 392,
    map3d: "7 MB",
  },
  payon: { code: "payon", name: "Payon", w: 300, h: 360, map3d: "12 MB" },
  archer: {
    code: "pay_arche",
    name: "Archer Village",
    w: 200,
    h: 200,
    map3d: "8 MB",
  },
  ayothaya: {
    code: "ayothaya",
    name: "Ayothaya",
    w: 320,
    h: 320,
    map3d: "11 MB",
  },
  shrine: {
    code: "ayo_dun02",
    name: "Ayothaya Ancient Shrine Inside",
    w: 300,
    h: 300,
    map3d: "5 MB",
  },
  bio4: {
    code: "lhz_dun04",
    name: "Bio Laboratory 4F",
    w: 300,
    h: 300,
    map3d: "5 MB",
  },
  magma3: {
    code: "mag_dun03",
    name: "Magma Dungeon 3F",
    w: 260,
    h: 260,
    map3d: "3 MB",
  },
  abyssGh1: {
    code: "gl_cas01_",
    name: "Abyss Glast Heim 1F",
    w: 400,
    h: 400,
    map3d: "6 MB",
  },
} satisfies Record<string, LuminaMap>;

export interface LuminaItem {
  id: number;
  name: string;
  /** false when the site has no picture of it */
  icon?: boolean;
  /** another item whose picture it shares (every Orrivane Crown has the same one), in place of its own id */
  picture?: number;
  /** a card's illustration in public/assets/images/lumina/items (300 x 400 WebP), shown large in place of an icon */
  card?: string;
}

/** Where to collect a step's items. */
export interface Hunt {
  map: LuminaMap;
  /** the monster that drops it, when the event page names one */
  monster?: string;
  /** its stats, for the monster card */
  mob?: MonsterCardData;
  /** the warp ticket the step gives to reach the map */
  ticket: LuminaItem;
}

export interface QuestStep {
  id: string;
  npc: string;
  map: LuminaMap;
  /** missing when the event page gives no coordinates */
  at?: { x: number; y: number };
  /** what to do, in one or two short lines */
  todo: string[];
  bring?: { item: LuminaItem; count: number };
  hunt?: Hunt;
  reward?: { exp: number; job: number };
  /** a screenshot in public/assets/images/lumina, shown when asked */
  shot?: { file: string; alt: string };
  warn?: string;
  /** a step done in several places on its map (3.1, 3.2 ...), shown in place of todo; the first is `at` */
  stops?: { npc: string; at: { x: number; y: number }; todo: string }[];
}

/** Where a step's pins go, numbered from its step number n: one pin, or one per place of its stops
    (3.1, 3.2 ...), a place visited twice carrying both numbers ("3.1/3.3"). */
export function stepPins(
  step: QuestStep,
  n: number,
): { x: number; y: number; label: string; npc: string }[] {
  if (!step.stops)
    return step.at ? [{ ...step.at, label: String(n), npc: step.npc }] : [];
  const pins: { x: number; y: number; label: string; npc: string }[] = [];
  step.stops.forEach((stop, i) => {
    const same = pins.find((p) => p.x === stop.at.x && p.y === stop.at.y);
    if (same) same.label += `/${n}.${i + 1}`;
    else pins.push({ ...stop.at, label: `${n}.${i + 1}`, npc: stop.npc });
  });
  return pins;
}

const ticket = (id: number, name: string): LuminaItem => ({
  id,
  name,
  icon: true,
});

/** Tamruan: RateMyServer's Renewal DB (mob 1584); picture drawn from the game's own sprite. */
const TAMRUAN: MonsterCardData = {
  id: 1584,
  name: "Tamruan",
  image: "/assets/images/lumina/tamruan.png",
  lv: 73,
  hp: 3717,
  race: "Demon",
  property: "Shadow 3",
  scale: "Large",
  def: 63,
  mdef: 30,
  hit: 315,
  element: {
    neutral: 100,
    water: 100,
    earth: 100,
    fire: 100,
    wind: 100,
    poison: 50,
    holy: 175,
    shadow: 0,
    ghost: 70,
    undead: 0,
  },
};

export const STEPS: QuestStep[] = [
  {
    id: "flame",
    npc: "Suspicious Flame",
    map: MAPS.prontera,
    at: { x: 219, y: 61 },
    todo: ["คุยเพื่อเริ่มเควส แล้วไป Payon"],
    shot: { file: "suspicious-flame", alt: "Suspicious Flame ใน Prontera" },
  },
  {
    id: "riftwatch",
    npc: "Riftwatch Device",
    map: MAPS.payon,
    at: { x: 71, y: 89 },
    todo: ["คุยกับเครื่อง แล้วไปหา Eugene ที่ Archer Village"],
  },
  {
    id: "eugene",
    npc: "Eugene",
    map: MAPS.archer,
    at: { x: 125, y: 78 },
    todo: [],
    stops: [
      { npc: "Eugene", at: { x: 125, y: 78 }, todo: "คุยกับ Eugene" },
      {
        npc: "Riftwatch Device",
        at: { x: 152, y: 151 },
        todo: "ไปตรวจเครื่องตามที่เธอขอ",
      },
      {
        npc: "Eugene",
        at: { x: 125, y: 78 },
        todo: "กลับมาบอก Eugene แล้วไป Ayothaya",
      },
    ],
  },
  {
    id: "somchai",
    npc: "สมชาย",
    map: MAPS.ayothaya,
    at: { x: 157, y: 111 },
    todo: ["หอกหัก ขอเศษเหล็กไปซ่อม"],
    bring: {
      item: { id: 1002665, name: "Somchai's Steel Fragment", icon: true },
      count: 5,
    },
    hunt: {
      map: MAPS.shrine,
      monster: "Tamruan",
      mob: TAMRUAN,
      ticket: ticket(1002669, "Ancient Shrine Moving Ticket"),
    },
    reward: { exp: 41_982_157, job: 5_000_000 },
    shot: {
      file: "bulletin-board",
      alt: "ป้าย Bulletin Board ที่สมชายวางไว้ในดันเจี้ยน",
    },
  },
  {
    id: "nim",
    npc: "นิ่ม",
    map: MAPS.ayothaya,
    at: { x: 157, y: 181 },
    todo: ["อยากได้เมล็ดที่ทำให้ดอกไม้ไม่เหี่ยว"],
    bring: {
      item: { id: 1002666, name: "Nim's Shining Object", icon: true },
      count: 10,
    },
    hunt: {
      map: MAPS.bio4,
      ticket: ticket(1002670, "Bio Laboratory 4F Moving Ticket"),
    },
    reward: { exp: 41_982_157, job: 5_000_000 },
  },
  {
    id: "mulila",
    npc: "หลวงพ่อมุลิลา",
    map: MAPS.ayothaya,
    at: { x: 132, y: 152 },
    todo: ["ขอเศษปมด้าย"],
    bring: {
      item: { id: 1002667, name: "Mulila's Thread Fragment", icon: true },
      count: 5,
    },
    hunt: {
      map: MAPS.magma3,
      ticket: ticket(1002671, "Magma Dungeon 3F Moving Ticket"),
    },
    reward: { exp: 41_982_157, job: 5_000_000 },
  },
  {
    id: "ratcha",
    npc: "รัชชา",
    map: MAPS.ayothaya,
    at: { x: 78, y: 172 },
    todo: ["ขอชิ้นส่วนของเล่นให้ลูกสาว"],
    bring: {
      item: { id: 1002668, name: "Ratcha's Toy Part", icon: true },
      count: 5,
    },
    hunt: {
      map: MAPS.abyssGh1,
      ticket: ticket(1002672, "Abyss Glast Heim 1st Moving Ticket"),
    },
    reward: { exp: 30_000_000, job: 5_000_000 },
  },
  {
    id: "chantika",
    npc: "จันทิกา",
    map: MAPS.ayothaya,
    at: { x: 221, y: 129 },
    todo: ["ฟังเพลงของเธอ แล้วไปที่ Mark of Memory"],
    shot: { file: "chantika", alt: "จันทิกาใน Ayothaya" },
  },
  {
    id: "thanatos",
    npc: "Mark of Memory",
    map: MAPS.ayothaya,
    at: { x: 91, y: 174 },
    todo: [
      "สร้าง Shrine of Memory แล้วเข้า",
      "เดินไปทางขวา คุยกับหลวงตาอารักษ์ (เปลวไฟ) แล้วกำจัด Thanatos",
      "ออกจากดัน แล้วคุยกับ Eugene จบเควส",
    ],
    shot: { file: "mark-of-memory", alt: "เมนูสร้างและเข้า Shrine of Memory" },
    warn: "หัวปาร์ตี้เท่านั้นที่คุย NPC ในเนื้อเรื่องได้ ออกกลางคันติดคูลดาวน์ 1 วัน",
  },
];

export const TOTAL_EXP = STEPS.reduce(
  (sum, s) => sum + (s.reward?.exp ?? 0),
  0,
);
export const TOTAL_JOB = STEPS.reduce(
  (sum, s) => sum + (s.reward?.job ?? 0),
  0,
);

export const ORRIVANE_FRAGMENT: LuminaItem = {
  id: 1002792,
  name: "Orrivane Fragment",
  icon: true,
};

export interface DailyQuest {
  map: LuminaMap;
  kills: number;
  exp: number;
  job: number;
  fragments: number;
}

/** Up to all three can be held at once; they reset at 04:00. */
export const DAILY = {
  npc: "จันทิกา",
  map: MAPS.ayothaya,
  at: { x: 221, y: 129 },
  reset: "04:00",
  quests: [
    {
      map: MAPS.bio4,
      kills: 100,
      exp: 25_000_000,
      job: 5_000_000,
      fragments: 20,
    },
    {
      map: MAPS.magma3,
      kills: 100,
      exp: 25_000_000,
      job: 5_000_000,
      fragments: 35,
    },
    {
      map: MAPS.abyssGh1,
      kills: 100,
      exp: 25_000_000,
      job: 5_000_000,
      fragments: 40,
    },
  ] satisfies DailyQuest[],
};

export interface BossMode {
  mode: "Normal" | "Hard";
  mob: MonsterCardData;
  drops: LuminaItem[];
  shot: string;
}

/** Thanatos of the Shrine of Memory, from the game's info window of each mode (event page screenshots): Lv 250,
    Large, Devil. The window lists nine elements (Ghost 175%, Poison 50%, the rest 100%), which is the Ghost 4 table,
    so Neutral 0% and "Ghost 4" are read from that table; HIT is not shown. */
const thanatos = (
  hp: number,
  def: number,
  mdef: number,
  id = 1708,
  image = "/assets/images/monsterDb/1708.gif",
): MonsterCardData => ({
  id,
  name: "Thanatos",
  image,
  lv: 250,
  hp,
  race: "Devil",
  property: "Ghost 4",
  scale: "Large",
  def,
  mdef,
  element: {
    neutral: 0,
    water: 100,
    earth: 100,
    fire: 100,
    wind: 100,
    poison: 50,
    holy: 100,
    shadow: 100,
    ghost: 175,
    undead: 100,
  },
});

const SWORD: LuminaItem = {
  id: 480136,
  name: "Magic Swordsman Thanatos's Sword [1]",
  icon: true,
};
const CARD: LuminaItem = {
  id: 4054,
  name: "Memory of Thanatos Card",
  icon: false,
  card: "4054-card",
};

/** Shrine of Memory (Memorial Dungeon). Thanatos: Lv 250, Large, Devil; damage taken by element, from its info window. */
export const SHRINE = {
  name: "Shrine of Memory",
  /** the instance's game map, for the Map viewer; size is about what it downloads with its models and pictures */
  map: { code: "1@lumi1", size: "3 MB" },
  entry: { npc: "Mark of Memory", map: MAPS.ayothaya, at: { x: 91, y: 174 } },
  party: 1,
  modes: [
    {
      mode: "Normal",
      mob: thanatos(2_000_000, 100, 50),
      drops: [CARD, SWORD, ORRIVANE_FRAGMENT],
      shot: "thanatos-normal",
    },
    {
      mode: "Hard",
      // Hard mode's own monster and picture
      mob: thanatos(
        5_000_000,
        200,
        100,
        20785,
        "/assets/images/monsterDb/20785.png",
      ),
      drops: [CARD, SWORD, ORRIVANE_FRAGMENT],
      shot: "thanatos-hard",
    },
  ] satisfies BossMode[],
};
