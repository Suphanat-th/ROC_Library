/** The MVP floors of Endless Tower, hand-kept. Some ids here are not the boss the name says (the page draws the
    picture by id); match by name when asking which boss is in the tower. */
export interface BossFloor {
  floor: number;
  bosses: {
    name: string;
    monsterIds: number[];
  }[];
}

export const floorData1to100: BossFloor[] = [
  { floor: 5, bosses: [{ name: "Mistress", monsterIds: [1059] }] },
  { floor: 10, bosses: [{ name: "Doppelganger", monsterIds: [1046] }] },
  {
    floor: 15,
    bosses: [
      { name: "Eddga", monsterIds: [1115] },
      { name: "Orc Lord", monsterIds: [1190] },
    ],
  },
  { floor: 20, bosses: [{ name: "Orc Hero", monsterIds: [1087] }] },
  { floor: 25, bosses: [{ name: "Lord of the Dead", monsterIds: [1373] }] },
  { floor: 30, bosses: [{ name: "Dracula", monsterIds: [1389] }] },
  { floor: 35, bosses: [{ name: "Turtle General", monsterIds: [1312] }] },
  { floor: 40, bosses: [{ name: "Lady Tanee", monsterIds: [1688] }] },
  { floor: 45, bosses: [{ name: "Drake", monsterIds: [1112] }] },
  {
    floor: 50,
    bosses: [
      { name: "White Lady", monsterIds: [1630] },
      { name: "Evil Snake Lord", monsterIds: [1418] },
    ],
  },
  {
    floor: 55,
    bosses: [
      { name: "Stormy Knight", monsterIds: [1251] },
      { name: "Garm", monsterIds: [1252] },
    ],
  },
  {
    floor: 60,
    bosses: [{ name: "Tao Gunka", monsterIds: [1583] }],
  },
  { floor: 65, bosses: [{ name: "Valkyrie Randgris", monsterIds: [1751] }] },
  {
    floor: 70,
    bosses: [
      { name: "Dark Lord", monsterIds: [1272] },
      { name: "Baphomet", monsterIds: [1039] },
    ],
  },
  { floor: 75, bosses: [{ name: "Nightmare Amon Ra", monsterIds: [2362] }] },
  { floor: 80, bosses: [{ name: "Gloom Under Night", monsterIds: [1768] }] },
  { floor: 85, bosses: [{ name: "Thanatos Phantom", monsterIds: [1708] }] },
  { floor: 90, bosses: [{ name: "Golden Thief Bug", monsterIds: [1086] }] },
  { floor: 95, bosses: [{ name: "Fallen Bishop", monsterIds: [1871] }] },
  { floor: 100, bosses: [{ name: "Entweihen Crothen", monsterIds: [1957] }] },
];

/** Floor 101-200, not open in the game yet: kept for when the enhanced-tier tab switch is re-enabled. */
export const floorData101to200: BossFloor[] = [
  { floor: 105, bosses: [{ name: "Mistress", monsterIds: [1150] }] },
  { floor: 110, bosses: [{ name: "Golden Thief Bug", monsterIds: [1086] }] },
  { floor: 115, bosses: [{ name: "Ifrit", monsterIds: [1832] }] },
  { floor: 120, bosses: [{ name: "Gloom Under Night", monsterIds: [1768] }] },
  { floor: 125, bosses: [{ name: "Ktullanux", monsterIds: [1719] }] },
  {
    floor: 130,
    bosses: [
      { name: "Dark Lord", monsterIds: [1272] },
      { name: "Baphomet", monsterIds: [1039] },
    ],
  },
  { floor: 135, bosses: [{ name: "Valkyrie Randgris", monsterIds: [1765] }] },
  { floor: 140, bosses: [{ name: "Vesper", monsterIds: [1734] }] },
  {
    floor: 145,
    bosses: [
      { name: "Stormy Knight", monsterIds: [1251] },
      { name: "Garm", monsterIds: [1252] },
    ],
  },
  {
    floor: 150,
    bosses: [
      { name: "White Lady", monsterIds: [1630] },
      { name: "Evil Snake Lord", monsterIds: [1708] },
    ],
  },
  { floor: 155, bosses: [{ name: "Gopinich", monsterIds: [1184] }] },
  { floor: 160, bosses: [{ name: "Osiris", monsterIds: [1038] }] },
  { floor: 165, bosses: [{ name: "Turtle General", monsterIds: [1259] }] },
  { floor: 170, bosses: [{ name: "Dracula", monsterIds: [1399] }] },
  { floor: 175, bosses: [{ name: "Lord of the Dead", monsterIds: [1373] }] },
  { floor: 180, bosses: [{ name: "Orc Hero", monsterIds: [1087] }] },
  {
    floor: 185,
    bosses: [
      { name: "Eddga", monsterIds: [1023] },
      { name: "Detardeurus", monsterIds: [1869] },
    ],
  },
  { floor: 190, bosses: [{ name: "Doppelganger", monsterIds: [1671] }] },
  { floor: 195, bosses: [{ name: "Fallen Bishop", monsterIds: [1874] }] },
  { floor: 200, bosses: [{ name: "Naght Sieger", monsterIds: [1956] }] },
];
