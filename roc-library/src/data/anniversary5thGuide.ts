import type { Part2Update, StoryGuide } from "@/types/anniversary";

/** What cuts across the Story Quest's Chapters, copied from the official Story Quest page. */
export const STORY_GUIDE: StoryGuide = {
  period: "28 ต.ค. 2026 – 13 ม.ค. 2027 (05:59)",
  notes: [
    "แทบทุก Chapter ต้องอยู่ในร่าง Marin ถ้ายังไม่มี รับร่างได้จาก NPC ของเควส",
    "วัตถุดิบของ Chapter II และ V ได้จากมอนสเตอร์ [Event] เองเมื่อรับเควสไว้ และได้เฉพาะตอนรับเควสอยู่",
    "ตอนส่งเควสวัตถุดิบ ระบบลบวัตถุดิบชนิดนั้นที่ถืออยู่ทั้งหมด ไม่ใช่แค่จำนวนที่ใช้",
    "ทุก Chapter ให้ World Fruit x100 ยกเว้น Extended / Awakened ที่ผ่านเควสซ้ำ จะได้แค่ World Fruit",
    "Chapter I ต้นทางเขียนทั้ง \"ทำได้ 1 ครั้งต่อตัวละคร\" และ \"ไม่จำกัดตามตัวละคร\" ขัดกัน ควรตรวจในเกม",
  ],
  hiNovice: [
    { job: "Hi Swordman", place: "Izlude (52 168)" },
    { job: "Hi Thief", place: "Thief Guild (moc_prydb1 44 125)" },
    { job: "Hi Acolyte", place: "Prontera (234 314)" },
    { job: "Hi Archer", place: "Archer Village (pay_archer 141 161)" },
    { job: "Hi Mage", place: "Geffen (67 176)" },
    { job: "Hi Merchant", place: "Alberta (37 41)" },
  ],
  hiClass: [
    "เมื่อ Job LV 40 ขึ้นไป ไปที่ Juno (yuno 90 318)",
    "เข้าแมพแล้วคุยกับ Book of Ymir",
    "คุยกับ NPC ของอาชีพตัวเอง เพื่อเป็น Hi Class Job 2",
  ],
  equipment: [
    {
      name: "Time Keeper Robe",
      from: "Time Guardian Box2 (Chapter III)",
      detail:
        "Enchant ธาตุที่ NPC Enchant Property Manage · prt_q 145 295 ผลสุ่ม · ครั้งแรก 500,000 Zeny รีเซ็ตธาตุครั้งละ 1,000,000 Zeny",
    },
    {
      name: "Noblesse Refine Ticket",
      from: "Noblesse Set (Chapter IV)",
      detail:
        "NPC Explorer Uncle · prt_q 145 285 · มี 3 ใบ ใบละ 10,000,000 Zeny ใช้อัปเกรดได้เฉพาะ Noblesse Set 3 ชิ้นตามหน้าทางการ",
    },
    {
      name: "5th ROC Anniversary Ring [1]",
      from: "Chapter V",
      detail: "ซื้อ 10,000,000 Zeny ได้ 1 ครั้งต่อตัวละคร",
    },
  ],
};

/** The Part 2 update (2 Dec 2026), copied from the official Part 2 page; its pictures are not read, so some lists are partial. */
export const PART2_UPDATE: Part2Update = {
  period: "2 ธ.ค. 2026 12:00 – 13 ม.ค. 2027 05:59",
  groups: [
    {
      title: "Marin",
      lines: [
        "เวลาแปลงร่าง Marin ลดจาก 15 นาที เหลือ 1 นาที",
        "บัฟความเร็วเคลื่อนที่และ EXP ของร่าง Marin เพิ่มจาก 15 นาที เป็น 30 นาที",
        "ลดความยากของ Story Quest (จำนวนที่ต้องเก็บ/ฆ่าใน Chapter I, II และ V ลดลง)",
      ],
    },
    {
      title: "VIP Black Card shop",
      lines: [
        "เพิ่ม Transformer (Marin) ราคา 2 VIP Black Card ต่อชิ้น",
        "ขาย 9 ธ.ค. 2026 12:00 – 6 ม.ค. 2027 (ก่อนปิดเซิร์ฟเวอร์เพื่อบำรุงรักษา)",
        "NPC Happy Chrome กลางเมือง Morroc",
      ],
    },
    {
      title: "World Fruit shop",
      lines: ["เพิ่ม Costume Dragonhelm Gold และ 5th Anniv Ring Enchant Ticket", "ยังมีของใหม่อีกบางรายการที่หน้าทางการแสดงเป็นรูป"],
    },
    {
      title: "Fairy Jumping Event",
      lines: [
        "NPC Fairy Jumping Event ที่ Izlude 95 125 (ย้ายพิกัดใหม่)",
        "ต้องมี 5th Anniversary Jumping Event Ticket",
        "เลือกอาชีพแล้วได้ตัวละคร Class 2-1, 2-2 หรือ Extended Class 1 ที่ Base LV 99 / Job LV 1 ทันที",
        "มีเมนูนำทางพาไป Izlude Dungeon เพื่อเริ่ม Chapter I หลังเปลี่ยนอาชีพ",
      ],
    },
    {
      title: "มอนสเตอร์ [Event]",
      lines: [
        "Savage, Muka, Marina ออกพร้อมกันแมพละ 60 ตัว ที่ pay_fild01 / 07 / 08 / 10 และไม่ออกใน Payon Cave 1F – 3F แล้ว · HP 15,000 → 5,000",
        "Desert Wolf แมพละ 50 ตัว ที่ moc_pryd02 / 03 / 04 · Jakk แมพละ 100 ตัว ที่ in_sphinx1 / 2 · HP 50,000 → 35,000 · Desert Wolf ไม่โจมตีก่อนแล้ว",
        "Hydrolancer แมพละ 60 ตัว ที่ prt_fild01 / 03 / 05 / 06 / 08 และออกทุกวันจนจบกิจกรรม (เดิมเฉพาะ ศ · ส · อา)",
        "ดรอป Oridecon, Elunium และ Echo Stone Fragment จาก Monster Event เพิ่มขึ้น · Jam Pancake เบาลงจากชิ้นละ 15 เหลือ 1",
      ],
    },
    {
      title: "Wicked Blue Mutant Dragon",
      lines: [
        "อยู่ที่ Bossnia F1 – F4 แมพละ 1 ตัว เกิดใหม่ 1 นาทีหลังถูกฆ่า",
        "มี Green Aura: รับดาเมจเพียง 10% ของที่ผู้เล่นทำ",
        "ดรอป Flower Left By Bossnia, 5th Anniversary Furnace และ 5th Anniversary Hammer",
      ],
    },
  ],
};

/** One [NFS] Gacha Ticket is worth this many World Fruit. */
export const WORLD_FRUIT_PER_TICKET = 1_200;

/** Where World Fruit comes from; one World Fruit counts toward the Gacha Ticket price. */
export const WORLD_FRUIT_SOURCES: {
  source: string;
  amount: number;
  unit: string;
  detail: string;
  /** where on the 5th Anniversary page to learn how */
  href: string;
}[] = [
  {
    source: "Main Quest · มี Marin Transform Item",
    amount: 600,
    unit: "ชิ้น",
    detail: "ครบ 6 Chapter · Chapter ละ 100",
    href: "/5thAnvs#map-title",
  },
  {
    source: "Main Quest · ไม่มี Marin Transform Item",
    amount: 500,
    unit: "ชิ้น",
    detail: "ได้ 5 Chapter · Chapter VI ต้องมี Marin Transform Item",
    href: "/5thAnvs#map-title",
  },
  {
    source: "Daily Quest",
    amount: 20,
    unit: "ชิ้น/วัน",
    detail: "ได้เควสแบบสุ่ม ทำได้วันละครั้ง · เควสละ 20 ชิ้น",
    href: "/5thAnvs#recurring-title",
  },
  {
    source: "Weekly Quest",
    amount: 60,
    unit: "ชิ้น/สัปดาห์",
    detail: "ทำได้ 3 เควส · เควสละ 20 ชิ้น รวม 60 (โปรโมชัน 3 เท่าจบแล้วเมื่อ 2 ธ.ค. 2026)",
    href: "/5thAnvs#recurring-title",
  },
  {
    source: "Dragon Cataclysm",
    amount: 100,
    unit: "ชิ้น",
    detail: "ได้ Black Soul ×100 และ 1 Black Soul = 1 World Fruit · ทำได้ทุกวัน พัก 4 วันต่อครั้ง",
    href: "/5thAnvs#recurring-title",
  },
  {
    source: "Side Quest · World Fruit",
    amount: 50,
    unit: "ชิ้น/วัน",
    detail: "สุ่มเควสวันละ 1 อัน จ่าย 555,555 Zeny ต่อครั้ง · ได้ Echo Stone ×30 ด้วย",
    href: "/5thAnvs#recurring-title",
  },
  {
    source: "Side Quest · Mutant Dragon",
    amount: 50,
    unit: "ชิ้น",
    detail: "ได้ Black Soul ×50 และ 1 Black Soul = 1 World Fruit · พัก 4 วันต่อครั้ง · ต้องผ่าน Chapter V",
    href: "/5thAnvs#recurring-title",
  },
  {
    source: "World Event · เซิร์ฟเวอร์ครบ 5,555 เควส",
    amount: 20,
    unit: "ชิ้น/วัน",
    detail: "ทุกคนในเซิร์ฟเวอร์ได้วันละ 20 ชิ้น",
    href: "/5thAnvs#recurring-title",
  },
];


/**
 * How to reach one Gacha Ticket's worth of World Fruit, for the plan on the main page. Every figure
 * is copied from the quests above it; the weekly counts are the part to check against the game.
 */
export const WORLD_FRUIT_PLAN = {
  /** World Fruit each finished Chapter gives */
  perChapter: 100,
  /** Chapters finished: all six with a Marin Transform Item, five without (Chapter VI needs it) */
  chapters: { withMarin: 6, withoutMarin: 5 },
  /** Sources that come back, per week */
  repeating: [
    {
      id: "daily",
      name: "Daily Quest",
      claimsPerWeek: 7,
      perClaim: 20,
      how: "เควสสุ่มวันละ 1 อัน × 20 ชิ้น × ทุกวัน",
      itemImageId: 6435,
      requiresChapter: 3,
    },
    {
      id: "weekly",
      name: "Weekly Quest",
      claimsPerWeek: 3,
      perClaim: 20,
      how: "3 เควส × 20 ชิ้น × สัปดาห์ละครั้ง · โปรโมชัน 3 เท่าจบแล้วเมื่อ 2 ธ.ค. 2026",
      itemImageId: 6435,
      requiresChapter: 5,
    },
    {
      id: "dragon",
      name: "Dragon Cataclysm",
      claimsPerWeek: 1.75,
      perClaim: 100,
      how: "ได้ Black Soul ×100 · ทำได้ทุกวันแต่พัก 4 วัน จึงได้สูงสุด 7 ÷ 4 = 1.75 ครั้งต่อสัปดาห์",
      itemImageId: 6914,
      tradable: true,
      exchange: { label: "World Fruit", rate: "1 : 1", itemImageId: 6435 },
      requiresChapter: 5,
    },
    {
      id: "sideFruit",
      name: "Side Quest · World Fruit",
      claimsPerWeek: 7,
      perClaim: 50,
      how: "สุ่มเควสวันละ 1 อัน (จ่าย 555,555 Zeny ต่อครั้ง) ได้ World Fruit ×50 และ Echo Stone ×30 · หน้าทางการไม่ระบุว่าต้องผ่าน Chapter ใด",
      itemImageId: 6435,
    },
    {
      id: "sideDragon",
      name: "Side Quest · Mutant Dragon",
      claimsPerWeek: 1.75,
      perClaim: 50,
      how: "ฆ่า Wicked Blue Mutant Dragon 1 ตัว ได้ Black Soul ×50 · พัก 4 วัน จึงได้สูงสุด 7 ÷ 4 = 1.75 ครั้งต่อสัปดาห์",
      itemImageId: 6914,
      tradable: true,
      exchange: { label: "World Fruit", rate: "1 : 1", itemImageId: 6435 },
      requiresChapter: 5,
    },
    {
      id: "event",
      name: "World Event",
      claimsPerWeek: 7,
      perClaim: 20,
      how: "20 ชิ้น × ทุกวัน · เมื่อเซิร์ฟเวอร์ครบ 5,555 เควส",
      itemImageId: 6435,
      conditional: true,
    },
  ] as {
    id: string;
    name: string;
    claimsPerWeek: number;
    perClaim: number;
    how: string;
    requiresChapter?: number;
    /** the item it pays in: its picture is items/<itemImageId>.bmp */
    itemImageId: string | number;
    /** the payment can be traded between players */
    tradable?: boolean;
    /** what the payment can be turned into */
    exchange?: { label: string; rate: string; itemImageId?: string | number };
    /** only counts when something outside the player's hands happens */
    conditional?: boolean;
  }[],
  /** what the numbers assume, shown to the player so they can check them */
  assumptions: [
    "Daily ได้เควสแบบสุ่มวันละ 1 อัน เควสละ 20 ชิ้น จึงได้วันละ 20 ชิ้น",
    "Weekly ทำได้ครบ 3 เควส เควสละ 20 ชิ้น รวม 60 ชิ้นต่อสัปดาห์ (โปรโมชัน 3 เท่าของ 4 พ.ย. – 2 ธ.ค. 2026 จบแล้ว)",
    "Dragon Cataclysm ให้ Black Soul ×100 ซึ่ง 1 Black Soul = 1 World Fruit ทำได้ 1 เควสต่อ 4 วัน ตั้งแต่ Part 2 ทำได้ทุกวัน จึงนับเป็น 7 ÷ 4 = 1.75 ครั้งต่อสัปดาห์ (ค่าสูงสุด)",
    "Side Quest World Fruit ได้วันละ 50 โดยต้องจ่าย 555,555 Zeny ต่อวัน (ราว 3.9 ล้าน Zeny ต่อสัปดาห์) หน้าทางการไม่บอกเงื่อนไข Chapter จึงนับว่าทำได้เลย ส่วน Mutant Dragon ต้องผ่าน Chapter V ได้ Black Soul ×50 ทุก 4 วัน",
    "World Event ได้ 20 ชิ้นต่อวัน เมื่อเซิร์ฟเวอร์ครบ 5,555 เควส ผู้เล่นคุมไม่ได้ จึงแยกไว้ ไม่รวมในยอดหลัก",
    "จำนวนวันเป็นค่าประมาณ ปัดขึ้น และเริ่มนับเมื่อปลดล็อกครบทุกเควสแล้ว",
  ],
};
