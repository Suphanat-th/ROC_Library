/** The Awakening quest (see GLOSSARY), hand-kept from the official event page "ปลดผนึกแห่งพลัง Unlocking the Seal"
    (updated 27 March 2026) and the owner's map of the two Light sets. */

export const AWAKENING_SOURCE = "https://roc.gnjoy.in.th/event/unlocking-the-seal/";
/** The Reached step: how many parts are done, from the first. */
export const AWAKENING_PROGRESS_KEY = "roc-awakening-progress";
/** The Light set the player was given (1 or 2). */
export const AWAKENING_LIGHT_SET_KEY = "roc-awakening-light-set";
/** How many lights of the chosen set are collected, from the first. */
export const AWAKENING_LIGHTS_KEY = "roc-awakening-lights";
/** The Wisdom pages pasted but not saved yet (the player checks them first), kept across reloads. */
export const AWAKENING_WISDOM_DRAFTS_KEY = "roc-awakening-wisdom-drafts";

export interface AwakeningMap {
  code: string;
  name: string;
  /** size in cells, as MapLinks.json gives it */
  w: number;
  h: number;
}

export const MAPS = {
  church: { code: "gl_church", name: "Glast Heim St. Abbey", w: 312, h: 312 },
  juno: { code: "yuno", name: "Juno", w: 400, h: 400 },
  odin1: { code: "odin_tem01", name: "Odin Shrine (West)", w: 400, h: 400 },
  odin2: { code: "odin_tem02", name: "Odin Shrine (South)", w: 400, h: 400 },
  odin3: { code: "odin_tem03", name: "Odin Shrine (North)", w: 400, h: 400 },
} satisfies Record<string, AwakeningMap>;

/** Who can take the quest. */
export const REQUIREMENT = { tier: "High Class", base: 99, job: 70 };
export const FINAL_ZENY = 128_550_000;

/** What the Awakened job brings, as the event page lists it. */
export const PERKS = [
  "Base / Job Level สูงสุด 120 / 75",
  "Status สูงสุด 130 ต่อค่า เมื่อ Base Level 100 ขึ้นไป (เดิม 99)",
  "Base ASPD สูงสุด 193 (เดิม 190)",
  "ได้ Rebeginer Ring เป็นรางวัลเมื่อเปลี่ยนอาชีพ",
];

export const NPCS = {
  sage: { name: "The Forgotten Sage", map: MAPS.juno, x: 156, y: 317, note: "ในปราสาท Juno (ย้ายมาจาก gl_church 157 99 หลัง 18 มี.ค. 2569)" },
  altar: { name: "แท่นบูชา (Altar)", map: MAPS.church, x: 124, y: 154, note: "วาง Stone ทั้ง 4 ที่นี่" },
};

/** The Warps into and out of the Glast Heim church, drawn on its map without a number. */
export const CHURCH_WARPS: { x: number; y: number }[] = [
  { x: 156, y: 8 },
  { x: 14, y: 296 },
  { x: 299, y: 48 },
];

/** The two Light sets (see GLOSSARY), read off the owner's map: five lights each, visited in order. Approximate. */
export const LIGHT_SETS: {
  id: 1 | 2;
  name: string;
  tone: "red" | "blue";
  /** the team's mascot, a monster with a GIF in monsterDb/ (Thanatos Phantom for red, Valkyrie for blue) */
  mascot: { id: number; name: string };
  lights: { x: number; y: number }[];
}[] = [
  {
    id: 1,
    name: "ทีมแดง",
    tone: "red",
    mascot: { id: 1708, name: "Thanatos Phantom" },
    lights: [
      { x: 282, y: 34 },
      { x: 29, y: 255 },
      { x: 262, y: 283 },
      { x: 29, y: 292 },
      { x: 58, y: 163 },
    ],
  },
  {
    id: 2,
    name: "ทีมน้ำเงิน",
    tone: "blue",
    mascot: { id: 1765, name: "Valkyrie" },
    lights: [
      { x: 109, y: 62 },
      { x: 169, y: 293 },
      { x: 17, y: 163 },
      { x: 271, y: 96 },
      { x: 262, y: 155 },
    ],
  },
];

/** The Stone of Darkness Monster Hunt: 30 of each, in Odin Shrine. */
export const HUNT_COUNT = 30;
export const HUNT: { id: number; name: string; sprite: string }[] = [
  { id: 1752, name: "Skogul", sprite: "skogul" },
  { id: 1753, name: "Frus", sprite: "frus" },
  { id: 1754, name: "Skeggiold", sprite: "skeggiold" },
];

/** The MVPs the Stone of Spirit part may give, as the event page lists them, with the ids of the MVP Hunter. */
export const SPIRIT_MVPS: { id: number; name: string }[] = [
  { id: 1688, name: "Lady Tanee" },
  { id: 1582, name: "Deviling" },
  { id: 1059, name: "Mistress" },
  { id: 1120, name: "Ghostring" },
  { id: 1583, name: "Tao Gunka" },
  { id: 1630, name: "Bacsojin" },
  { id: 1046, name: "Doppelganger" },
  { id: 1190, name: "Orc Lord" },
  { id: 1086, name: "Golden Thief Bug" },
  { id: 1252, name: "Garm" },
  { id: 1096, name: "Angeling" },
  { id: 1389, name: "Dracula" },
  { id: 1087, name: "Orc Hero" },
  { id: 1492, name: "Samurai Specter" },
  { id: 1418, name: "Evil Snake Lord" },
  { id: 1388, name: "Arc Angeling" },
  { id: 1112, name: "Drake" },
  { id: 1157, name: "Pharaoh" },
  { id: 1251, name: "Stormy Knight" },
  { id: 1272, name: "Dark Lord" },
  { id: 1115, name: "Eddga" },
  { id: 1159, name: "Phreeoni" },
  { id: 1312, name: "Turtle General" },
];

/** Each Wisdom page of a Quiz try (see GLOSSARY) must be answered in about 15 seconds. */
/** How many pages a Quiz try has is not known for sure; pages of one try come within about QUIZ_SECONDS of each other,
    so a page that comes more than this long after the last one starts a new Quiz try. */
export const QUIZ_GAP_SECONDS = 60;
export const QUIZ_SECONDS = 15;
/** The Rune exception (see GLOSSARY): after this many pages answered "อ่าน" in a Quiz try, a page about the ancient
    rune (RUNE_WORD) is answered "..." because of a bug in the game. Remove it when the game is fixed. */
export const RUNE_AFTER_READS = 4;

export type PartId = "light" | "darkness" | "wisdom" | "spirit" | "finish";

export interface QuestPart {
  id: PartId;
  stone: string;
  /** the Stone's own word, put before the title (Light, Darkness, Wisdom, Spirit, Awaken) */
  short: string;
  /** the Stone's colour, the same in the Seal and on its part */
  color: string;
  title: string;
  /** what the part asks, line by line */
  lines: string[];
  reward: string;
}

/** The parts, in the order the quest asks for them. */
export const PARTS: QuestPart[] = [
  {
    id: "light",
    stone: "Stone of Light",
    short: "Light",
    color: "#f5c542",
    title: "ตามหาแสงที่ถูกต้อง",
    lines: [
      "รับเควส Awakening จาก The Forgotten Sage",
      "ไปที่ Glast Heim St. Abbey (gl_church) เกมจะสุ่มให้อยู่ทีมแดงหรือทีมน้ำเงิน (ดูสีเลขบนแสง)",
      "เก็บแสงทั้ง 5 จุดของทีมนั้นตามลำดับ 1 → 5",
      "กลับไปคุยกับ The Forgotten Sage",
    ],
    reward: "Stone of Light",
  },
  {
    id: "darkness",
    stone: "Stone of Darkness",
    short: "Darkness",
    color: "#9b6bff",
    title: "ล่ามอนสเตอร์ใน Odin Shrine",
    lines: [
      `ล่า Skogul, Frus และ Skeggiold อย่างละ ${HUNT_COUNT} ตัว`,
      "ระหว่างล่าจะได้ Darkness Essence ซึ่งใช้ตอบคำถามในขั้นต่อไป (แลกเปลี่ยนกับผู้เล่นอื่นไม่ได้)",
    ],
    reward: "Stone of Darkness + Darkness Essence",
  },
  {
    id: "wisdom",
    stone: "Stone of Wisdom",
    short: "Wisdom",
    color: "#38bdf8",
    title: "ตอบคำถามจาก Wisdom Book",
    lines: [
      "คุยกับ Wisdom Book ใช้ Darkness Essence 1 ชิ้นต่อการตอบ 1 รอบ",
      `ประโยคที่ยังไม่เคยขึ้นในรอบนั้น ตอบ "อ่าน" ประโยคที่เคยขึ้นแล้วในรอบเดียวกัน ตอบ "..."`,
      `มีเวลาราว ${QUIZ_SECONDS} วินาทีต่อข้อ ถ้าคะแนนไม่ถึง หา Essence มาตอบรอบใหม่ได้`,
      `ตอนนี้เกมบัค: ถ้าตอบ "อ่าน" ไปแล้ว ${RUNE_AFTER_READS} ข้อ แล้วข้อถัดไปเป็นประโยคเมืองรูนโบราณ ให้ตอบ "..." เสมอ (ตัวช่วยจะขึ้นเตือนสีแดง)`,
    ],
    reward: "Stone of Wisdom",
  },
  {
    id: "spirit",
    stone: "Stone of Spirit",
    short: "Spirit",
    color: "#ff4d6d",
    title: "ล่า MVP ที่เกมสุ่มให้",
    lines: ["เกมจะสุ่ม MVP ให้ 1 ตัว จาก 23 ตัว ไปล่าในแผนที่ปกติหรือดันเจี้ยน"],
    reward: "Stone of Spirit",
  },
  {
    id: "finish",
    stone: "Lost Ancient Record",
    short: "Awaken",
    color: "#2fbf71",
    title: "เปลี่ยนเป็นอาชีพ Awakened",
    lines: [
      "วาง Stone ทั้ง 4 ที่แท่นบูชาใน gl_church จะได้ Lost Ancient Record",
      `นำ Lost Ancient Record และ ${FINAL_ZENY.toLocaleString("en-US")} Zeny ไปให้ The Forgotten Sage`,
      "เริ่มเป็น Awakened Novice → Job 10 เป็น Awakened ขั้น 1 → Job 50 เป็น Awakened High Class",
    ],
    reward: "อาชีพ Awakened + Rebeginer Ring",
  },
];
