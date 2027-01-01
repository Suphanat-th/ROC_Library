"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useLoading } from "@/context/LoadingContext";
import teteGuild from "../../../public/assets/images/GuildImage/vanCleef.webp";
import dogGuild from "../../../public/assets/images/GuildImage/dog-small.webp";
import rocFunGuild from "../../../public/assets/images/GuildImage/rocfun.webp";
import { ArrowUpRight, ExternalLink, Heart, Search, X } from "lucide-react";
import { SidebarIcon } from "@/components/SidebarIcon";
import { useMenuBoot } from "./useMenuBoot";
import { useMember } from "@/utils/useMember";
import { ThemeSwitch } from "@/components/ThemeToggle";
import AccountArea from "@/layout/navbar/AccountArea";
import logo from "../../../public/assets/images/web/Logo.webp";

/** One Tool of the menu. */
interface MenuItem {
  id: string;
  name: string;
  /** The picture on its module: a file name (without .svg) in public/assets/images/menu. */
  icon: string;
  /** One line under the name, so a player can tell what a module does before opening it. */
  desc: string;
  href: string;
  /** Other addresses that open the same page (/skill opens the page of /status). */
  alsoAt?: string[];
  /** Opens in a new tab. */
  external?: boolean;
  /** Listed only while a Member is signed in on this device. */
  membersOnly?: boolean;
}

/* A section's colour (tokens --sec-* in globals.css, tuned for light and dark) says which section a module belongs
   to: the section's head and every module in it are drawn in it. The icons are full-colour pictures of their own
   (Fluent Emoji, see public/assets/images/menu/LICENSE.txt; Patch Convert, Costume and Monsters are WebP pictures made
   with Canva's image generator in the same flat style), so one Tool is told from the next by its picture. */
type Hue = "blue" | "violet" | "orange" | "green" | "pink";

interface Section {
  id: string;
  name: string;
  hue: Hue;
  items: MenuItem[];
}

/* Home has a row of its own above the sections. */
const home: MenuItem = { id: "home", name: "Home", icon: "home", href: "/", desc: "สถานะ Server และอีเวนต์ล่าสุด" };

/* The menu, in the order it is shown. A section with nothing to list (Member, for a visitor) is left out.
   Pages that exist but are not listed: /classes-stone, /vip-search, /atk-calc, /exp-calc, /visual. */
const menu: Section[] = [
  {
    id: "member",
    name: "Member",
    hue: "violet",
    items: [
      { id: "patch-convert", name: "Patch Convert", icon: "patch-convert.webp", href: "/patch-convert", membersOnly: true, desc: "แปลงข้อมูลแพตช์" },
      { id: "costume", name: "Simulator Costume ROC", icon: "costume.webp", href: "/costume", membersOnly: true, desc: "ลองแต่งตัวละคร อาชีพ ผม สี และ Costume" },
      { id: "monsters", name: "Monsters", icon: "monsters.webp", href: "/monsters", membersOnly: true, desc: "มอนสเตอร์ทั้งหมดของเกม พร้อมภาพ Sprite" },
    ],
  },
  {
    id: "events",
    name: "Events & Tools",
    hue: "orange",
    items: [
      { id: "5thAnvs", name: "5th Anniversary", icon: "5thAnvs.webp", href: "/5thAnvs", desc: "อีเวนต์ครบรอบ 5 ปี" },
      { id: "monster", name: "Monster x3", icon: "monster.webp", href: "/monsterx3", desc: "มอนสเตอร์ EXP/JOB x3 ของรอบนี้" },
      { id: "calcbp", name: "Battle Pass Calculator", icon: "calcbp.webp", href: "/calc-bp", desc: "คำนวณ Battle Pass" },
      { id: "randomscroll", name: "Random Scroll", icon: "randomscroll.webp", href: "/random-scroll", desc: "จำลองการสุ่ม Scroll" },
      { id: "mvp", name: "MVP Hunter", icon: "mvp.webp", href: "/mvp", desc: "จับเวลา MVP / Mini boss พร้อมเส้นทาง" },
      { id: "awakening", name: "Awakening Quest", icon: "awakening.webp", href: "/awakening", desc: "เควสปลดผนึก Awakened พร้อมตัวช่วยตอบ Wisdom quiz" },
    ],
  },
  {
    id: "dungeon",
    name: "Dungeon",
    hue: "green",
    items: [
      { id: "endlesstower", name: "Endless Tower", icon: "endlesstower.webp", href: "/endless-tower", desc: "ข้อมูล Endless Tower" },
      { id: "facewormnest", name: "Faceworm Nest Guide", icon: "facewormnest.webp", href: "/facewormnest-guide", desc: "คู่มือดันเจี้ยน Faceworm Nest" },
      { id: "toyfactory", name: "Toy Factory Guide", icon: "toyfactory.webp", href: "/toyfactory-guide", desc: "คู่มือดันเจี้ยน Toy Factory" },
      { id: "jittlebug", name: "Jittlebug", icon: "jittlebug.webp", href: "/jittlebug", desc: "แผนที่ดันเจี้ยน Jittlebug" },
      { id: "lumina", name: "Project Lumina Ep.1", icon: "lumina.webp", href: "/lumina", alsoAt: ["/lumina/shop"], desc: "เควส Episode 1, Daily, Thanatos และ Orrivane Shop" },
      { id: "lab", name: "Central Laboratory", icon: "lab.webp", href: "/central-lab", desc: "รหัสเข้าห้องแล็บกลางประจำวัน" },
    ],
  },
  {
    id: "simulator",
    name: "Simulator",
    hue: "blue",
    items: [
      { id: "refine", name: "Refine Simulator", icon: "refine.webp", href: "/refine", desc: "จำลองการตีบวก อุปกรณ์ทั่วไปและ BP พร้อม Options" },
      { id: "status-sim", name: "Status & Skill", icon: "status-sim.webp", href: "/status", alsoAt: ["/skill"], desc: "จำลองการอัพสเตตัสและสกิลของทุกอาชีพ" },
      { id: "cast-calc", name: "Cast Calculator", icon: "cast-calc.webp", href: "/cast-calc", desc: "คำนวณเวลาร่ายและ Delay ของสกิล" },
      { id: "aspd", name: "The Flash Calc (ASPD)", icon: "aspd.webp", href: "/aspd-calc", desc: "คำนวณความเร็วโจมตี (ASPD)" },
    ],
  },
  {
    id: "community",
    name: "Community",
    hue: "pink",
    items: [
      { id: "donate", name: "Donate", icon: "donate.webp", href: "/donate", desc: "สนับสนุนผู้พัฒนา" },
      { id: "say-something", name: "บอกเรา", icon: "say-something.webp", href: "/say-something", desc: "ส่งข้อความถึงผู้พัฒนา" },
      {
        id: "skin-game",
        name: "Skin UI",
        icon: "skin-game.webp",
        href: "https://drive.google.com/drive/u/0/folders/1pbN2d8I4M2cYRcuzhxrsn21nrMiX9pPw",
        external: true,
        desc: "ไฟล์ Skin UI บน Google Drive",
      },
    ],
  },
];

/** The menu name of the Tool at `path`, or null for a page the menu does not list. */
export function toolName(path: string): string | null {
  const all = [home, ...menu.flatMap((section) => section.items)];
  return all.find((item) => item.href === path || item.alsoAt?.includes(path))?.name ?? null;
}

function closeMenu() {
  const flip = document.getElementById("sidebar-flip") as HTMLInputElement | null;
  if (flip) flip.checked = false;
}

/* One Tool as a module: icon socket, name and one-line purpose. On a phone the modules sit two to a row and leave the
   purpose out (Home, which has a row to itself, keeps it). */
function MenuTile({
  item,
  hue,
  delay,
  first,
  wide = false,
}: {
  item: MenuItem;
  /** Its section's colour. */
  hue: Hue;
  /** Its turn (ms) in the wave of modules that folds down when the menu opens. */
  delay: number;
  /** The first search result: Enter opens it. */
  first: boolean;
  /** Has a whole row to itself. */
  wide?: boolean;
}) {
  const { pendingHref } = useLoading();
  const pathname = usePathname();
  const isActive = item.href === pathname || (!!pathname && !!item.alsoAt?.includes(pathname));
  const isPending = item.href === pendingHref;
  const lit = isActive || isPending;

  return (
    <Link
      href={item.href}
      prefetch={false}
      onClick={closeMenu}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
      aria-current={isActive ? "page" : undefined}
      data-tool=""
      title={item.desc}
      style={{ "--d": `${delay}ms`, "--color-primary": `var(--sec-${hue})` } as React.CSSProperties}
      className={`hud-item boot-tile group relative flex items-center gap-2.5 bg-base-100/80 py-1.5 pl-1.5 ${item.external ? "pr-6" : "pr-2 md:pr-4"} focus-visible:outline-2 focus-visible:outline-primary ${
        wide ? "min-h-14" : "min-h-14 md:min-h-[4.5rem] squat:min-h-12"
      } squat:py-1 ${wide ? "squat:min-h-12" : ""
      } ${lit ? "hud-item-active bg-primary/10" : ""} ${first ? "hud-item-first" : ""}`}
    >
      <SidebarIcon icon={item.icon} active={lit} />
      <span className={`min-w-0 flex-1 ${wide ? "sm:flex sm:items-baseline sm:gap-4" : ""}`}>
        <span className={`line-clamp-3 text-sm leading-5 font-semibold md:line-clamp-2 md:text-[0.95rem] ${lit ? "text-primary" : "text-base-content group-hover:text-primary"}`}>
          {item.name}
        </span>
        <span className={`mt-0.5 text-xs leading-4 text-base-content/65 ${wide ? "line-clamp-2" : "hidden md:line-clamp-2 squat:line-clamp-1"}`}>
          {item.desc}
        </span>
      </span>
      {isPending ? (
        <span className="loading loading-spinner loading-xs shrink-0 text-primary" aria-hidden="true" />
      ) : isActive ? (
        <span className="hud-mono flex shrink-0 items-center gap-1 text-[0.65rem] font-semibold tracking-wider text-primary">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_6px_currentColor]" />
          <span className={wide ? undefined : "max-md:sr-only"}>ที่นี่</span>
        </span>
      ) : null}
      {item.external ? (
        <ExternalLink aria-label="เปิดแท็บใหม่" className="absolute right-1.5 bottom-2.5 h-3.5 w-3.5 text-base-content/45 group-hover:text-primary" />
      ) : !lit ? (
        <ArrowUpRight aria-hidden="true" className="absolute right-1 bottom-2.5 h-3.5 w-3.5 -translate-x-1 translate-y-1 text-primary opacity-0 transition group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100" />
      ) : null}
    </Link>
  );
}

const supporters = [
  { img: teteGuild, label: "ลูกคุณหนูใจแตก" },
  { img: dogGuild, label: "หมากัดหมวด" },
  { img: rocFunGuild, label: "ROC หรรษา" },
];

export default function SidebarPage() {
  const { signedIn } = useMember();
  const [query, setQuery] = useState("");
  useMenuBoot();

  // Esc closes the menu; opening it puts the cursor in the search box, except on a touch screen, where that would
  // raise the keyboard over the menu.
  useEffect(() => {
    const flip = document.getElementById("sidebar-flip") as HTMLInputElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && flip?.checked) flip.checked = false;
    };
    const onChange = () => {
      // A menu closed by Esc or by choosing a Tool fires no change event, so the search is emptied on opening too.
      setQuery("");
      if (flip?.checked && window.matchMedia("(pointer: fine)").matches) document.getElementById("sidebar-search")?.focus();
    };
    document.addEventListener("keydown", onKey);
    flip?.addEventListener("change", onChange);
    return () => {
      document.removeEventListener("keydown", onKey);
      flip?.removeEventListener("change", onChange);
    };
  }, []);

  const q = query.trim().toLowerCase();
  const matches = (t: MenuItem, section = "") => !q || [t.name, t.desc, section].some((text) => text.toLowerCase().includes(q));
  const sections = menu
    .map((s) => ({ ...s, items: s.items.filter((t) => signedIn || !t.membersOnly) }))
    .filter((s) => s.items.length > 0);
  const total = 1 + sections.reduce((n, s) => n + s.items.length, 0);
  const homeFound = matches(home);
  const board = sections
    .map((s, i) => ({ ...s, number: i + 1, items: s.items.filter((t) => matches(t, s.name)) }))
    .filter((s) => s.items.length > 0);
  const found = (homeFound ? 1 : 0) + board.reduce((n, s) => n + s.items.length, 0);

  // Enter opens the first match, so a player can type a few letters and go.
  const openFirst = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || !q) return;
    document.querySelector<HTMLAnchorElement>("#sidebar-tools a[data-tool]")?.click();
  };

  return (
    <>
      <div aria-hidden="true" data-boot="scan" className="hud-scan" />

      {/* Head: brand, the player's controls (support, colour mode, account), and the way out */}
      <div data-boot="head" className="relative z-10 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-primary/25 px-3 py-2.5 sm:px-8">
        <Link
          href="/"
          prefetch={false}
          onClick={closeMenu}
          className="flex items-center gap-2 rounded-field px-1 transition-colors hover:text-primary"
        >
          <Image src={logo} alt="ROC Library Logo" width={40} height={40} className="object-contain" />
          <span className="text-lg font-semibold">
            ROC <span className="text-primary">Library</span>
          </span>
        </Link>
        <label
          htmlFor="sidebar-flip"
          className="btn btn-ghost btn-sm order-2 ml-auto cursor-pointer gap-2 border border-primary/25 text-base-content/80 hover:border-primary/60 hover:text-primary lg:order-3 lg:ml-0"
          aria-label="Close menu"
        >
          <span className="hud-mono hidden text-[0.65rem] tracking-wider text-base-content/50 sm:inline">ESC</span>
          <X aria-hidden="true" className="h-5 w-5" />
        </label>
        <div className="order-3 flex w-full flex-wrap items-center gap-2 lg:order-2 lg:ml-auto lg:w-auto lg:justify-end">
          <Link
            href="/donate"
            prefetch={false}
            onClick={closeMenu}
            style={{ "--color-primary": "var(--sec-rose)" } as React.CSSProperties}
            className="btn btn-sm gap-1.5 border-primary/50 bg-primary/10 text-primary hover:border-primary hover:bg-primary/20"
          >
            <Heart aria-hidden="true" className="h-4 w-4" />
            สนับสนุน
          </Link>
          <ThemeSwitch />
          <AccountArea />
        </div>
      </div>

      {/* Tools */}
      <nav aria-label="เมนูหลัก" className="relative z-10 flex-1 overflow-y-auto px-3 py-4 sm:px-8 sm:py-5 xl:py-3.5 squat:py-2">
        <div className="mx-auto max-w-[96rem]">
          {/* Title + search: the one thing most visits come here to do */}
          <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-6 squat:mb-2">
            <div data-boot="title" className="shrink-0">
              <p data-boot="eyebrow" className="hud-mono hidden text-[0.65rem] uppercase tracking-[0.25em] text-primary sm:block squat:hidden">Menu index</p>
              <h1 className="text-xl font-semibold leading-tight sm:text-3xl squat:text-2xl">
                เลือกเมนู <span className="text-primary">ที่ต้องการ</span>
              </h1>
            </div>
            <label data-boot="search" className="hud-search input flex h-11 w-full items-center gap-3 bg-base-100/80 sm:max-w-md squat:h-10">
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
              <input
                id="sidebar-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={openFirst}
                placeholder="พิมพ์ชื่อเมนูแล้วกด Enter"
                aria-label="ค้นหาเมนู"
                className="min-w-0 grow"
                autoComplete="off"
              />
              <span className="hud-mono shrink-0 text-[0.65rem] tracking-wider text-base-content/50" aria-live="polite">
                {q ? `${found}/${total}` : `${total} MENUS`}
              </span>
            </label>
          </div>

          <div id="sidebar-tools">
            {homeFound && (
              <div data-boot="home" className="mb-5 squat:mb-2">
                <MenuTile item={home} hue="blue" delay={50} first={!!q} wide />
              </div>
            )}

            {/* The board: one column per section on a wide screen, flowing into fewer columns as it narrows */}
            <div
              style={{ "--cols": sections.length } as React.CSSProperties}
              className="md:columns-3 md:gap-4 xl:grid xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))] xl:items-start"
            >
              {board.map((section, c) => (
                <section key={section.id} data-boot="bay" aria-label={section.name} className="mb-5 break-inside-avoid xl:mb-0">
                  <h2
                    data-boot="bay-head"
                    className="hud-bay mb-2.5 flex items-baseline gap-2.5 pb-1.5 squat:mb-1.5 squat:pb-1"
                    style={{ "--d": `${60 + c * 45}ms`, "--color-primary": `var(--sec-${section.hue})` } as React.CSSProperties}
                  >
                    <span data-boot="bay-number" className="hud-mono text-2xl font-semibold leading-none text-primary">
                      {String(section.number).padStart(2, "0")}
                    </span>
                    <span data-boot="bay-name" className="text-sm font-semibold uppercase tracking-widest">{section.name}</span>
                    <span className="hud-mono ml-auto text-[0.65rem] tracking-wider text-base-content/50">
                      ×{section.items.length}
                    </span>
                  </h2>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-1.5 squat:gap-1">
                    {section.items.map((tool, row) => (
                      <MenuTile
                        key={tool.id}
                        item={tool}
                        hue={section.hue}
                        delay={90 + c * 45 + row * 25}
                        first={!!q && !homeFound && c === 0 && row === 0}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>

          {found === 0 && (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="hud-mono text-base-content/60">ไม่พบเมนูที่ตรงกับ &quot;{query}&quot;</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  document.getElementById("sidebar-search")?.focus();
                }}
                className="btn btn-sm btn-outline btn-primary"
              >
                ล้างคำค้น
              </button>
            </div>
          )}

          <p className="mt-2 text-center text-xs text-base-content/60 sm:hidden">© 2025 ROC Library</p>
        </div>
      </nav>

      {/* Footer */}
      <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 border-t border-primary/25 bg-base-200/80 px-3 py-2 pr-16 sm:px-8 sm:pr-20">
        <p className="hud-mono text-xs font-semibold uppercase tracking-widest text-primary/80">Supporter</p>
        <ul className="flex items-center gap-2">
          {supporters.map((g) => (
            <li key={g.label} data-boot="supporter" className="tooltip tooltip-top" data-tip={g.label}>
              <Image
                src={g.img}
                alt={g.label}
                width={32}
                height={32}
                className="h-8 w-8 rounded-field border-2 border-base-100 object-cover"
              />
            </li>
          ))}
        </ul>
        <p className="ml-auto text-xs text-base-content/60 max-sm:hidden">© 2025 ROC Library. All rights reserved.</p>
      </div>
    </>
  );
}
