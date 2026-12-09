import { loadLatestMonsterX3Event } from "@/data/monsterx3";
import { loadScrolls } from "@/data/scroll";
import type { HomeSlide, SlideTone } from "@/types/homeSlide";
import type { ScrollDef } from "@/types/scroll";

/** Dates in Thai style (Buddhist year), in Thailand time, as the game's announcements write them. */
const thaiDate = (iso: string) =>
  new Date(iso).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** How many pictures the reel on a Scroll slide shows. */
const REEL_SIZE = 5;

/**
 * The rewards shown on the 5th Anniversary rewards slide, picked by hand (the middle one first).
 * They have no rarity, so every card takes one Tier colour.
 */
const ANNIVERSARY_REEL: NonNullable<Extract<HomeSlide["art"], { kind: "reel" }>["prizes"]> = [
  { id: "18202", name: "[NFS] Narcissus Bow" },
  { id: "13348", name: "[NFS] Huuma Shuriken Clearness" },
  { id: "410250", name: "[NFS] Odin Mask" },
  { id: "500080", name: "[NFS] Blessed Knife" },
  { id: "590094", name: "[NFS] Meteor Striker" },
].map(({ id, name }) => ({
  src: `/assets/images/anvs/baphomet/${id}.bmp`,
  tier: "SR" as const,
  name,
}));

function scrollSlide(
  scroll: ScrollDef,
  tone: SlideTone,
  kicker: string,
  /** Cover art made for this Scroll; without it the rarest Prizes are shown as a reel. */
  cover?: string,
): HomeSlide {
  // Rarest Prizes first; two Prizes that share one picture count once.
  const rarest = [...scroll.prizes].sort((a, b) => a.rate - b.rate);
  const seen = new Set<string>();
  const prizes = rarest
    .filter((p) => !seen.has(p.image) && seen.add(p.image))
    .slice(0, REEL_SIZE)
    .map((p) => ({ src: p.image, tier: p.tier, name: p.name }));

  return {
    id: scroll.id,
    href: `/random-scroll?scroll=${scroll.id}`,
    tone,
    kicker,
    title: scroll.title,
    description: "จำลองการสุ่มและลุ้นรางวัลหายาก ได้ไม่จำกัดครั้ง",
    meta: `${scroll.prizes.length} รางวัล · หายากสุด ${rarest[0].rate}%`,
    cta: "ลองสุ่มเลย",
    art: cover
      ? { kind: "picture", src: cover, alt: `${scroll.title} และรางวัลหายาก` }
      : { kind: "reel", prizes },
  };
}

/**
 * The banners of the home page, in the order they are shown. Event slides are built from the
 * same files as their pages, so a new round of Monster x3 needs no change here; a new Scroll
 * takes the place of the one below.
 */
export async function buildHomeSlides(): Promise<HomeSlide[]> {
  const [event, scrolls] = await Promise.all([
    loadLatestMonsterX3Event(),
    loadScrolls(),
  ]);

  const strongest = [...event.monsters].sort((a, b) => b.exp - a.exp).slice(0, 3);
  const areas = new Set(event.monsters.map((m) => m.group)).size;

  // Order: the Scroll on sale now, the Refine simulator, then the events.
  // Only the Scroll on sale now gets a poster; older ones stay in the Scroll picker.
  const current = scrolls.find((s) => s.id === "sagittarius2026");
  const slides: HomeSlide[] = [];
  if (current)
    slides.push(
      scrollSlide(
        current,
        "sagittarius",
        "SCROLL SIMULATOR",
        "/assets/images/scroll/cover/sagittarius2026.webp",
      ),
    );

  slides.push({
    id: "refine",
    href: "/refine",
    tone: "forge",
    kicker: "REFINE SIMULATOR",
    title: "จำลองตีบวก",
    description: "ตีบวกอุปกรณ์และ BP ดูโอกาสสำเร็จ ของที่ต้องเตรียม และค่าใช้จ่ายเฉลี่ยก่อนตีจริง",
    cta: "ลองตีบวก",
    art: {
      kind: "picture",
      src: "/assets/images/home/refine.webp",
      alt: "ช่างตีเหล็กเงื้อค้อนตีบวกบนทั่ง รายล้อมด้วยแร่และเตา God Furnace",
    },
  });

  slides.push(
    {
      id: "monsterx3",
      href: "/monsterx3",
      tone: "desert",
      kicker: "TRIPLE EXP",
      title: event.title,
      description: `EXP และ JOB x${event.multiplier} ใน ${areas} พื้นที่ ดูว่าไปล่าที่ไหนคุ้มสุด`,
      meta: `${thaiDate(event.from)} – ${thaiDate(event.to)} · ${event.monsters.length} มอนสเตอร์`,
      cta: "ดูรายชื่อมอนสเตอร์",
      glyph: `×${event.multiplier}`,
      art: {
        kind: "monsters",
        images: strongest.map((m) => ({
          src: `/assets/images/monsterDb/${m.id}.gif`,
          alt: m.name ?? `Monster ${m.id}`,
        })),
      },
    },
    {
      id: "anniversary5th",
      href: "/5thAnvs",
      tone: "anniversary",
      kicker: "5TH ANNIVERSARY",
      title: "ครบรอบ 5 ปี ROC",
      description: "Chapter 6 เมือง เควสรายวัน และของรางวัลฉลองครบรอบ",
      cta: "เปิดดูกิจกรรม",
      glyph: "5",
      art: { kind: "party" },
    },
    {
      id: "anniversary5th-rewards",
      href: "/5thAnvs/rewards",
      tone: "anniversary",
      kicker: "5TH ANNIVERSARY REWARDS",
      title: "ของรางวัลฉลองครบรอบ 5 ปี",
      description: "แลกอาวุธ Ancient Weapon Set และชุด Gacha Event ด้วย Gacha Ticket",
      meta: "Phase 2 เริ่ม 2 ธ.ค. 2026 · Baphomet และ Moonlight",
      cta: "ดูของรางวัล",
      art: { kind: "reel", prizes: ANNIVERSARY_REEL },
    },
  );

  return slides;
}
