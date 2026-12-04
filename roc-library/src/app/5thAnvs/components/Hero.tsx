import type { CSSProperties } from "react";
import { ANNIVERSARY_INFO_SECTIONS } from "@/data/anniversary5thInfo";
import FloatingArt from "./FloatingArt";

const LINKS = [
  ...ANNIVERSARY_INFO_SECTIONS.map((s) => ({ href: `#${s.id}`, label: s.title })),
  { href: "#rewards", label: "Rewards" },
];

/** Poster header of the page: the title, links to each section and the Floating art. */
export default function Hero() {
  /** Which turn a block takes in the rise (CSS, "anvs-rise"). */
  const turn = (i: number) => ({ "--turn": i }) as CSSProperties;

  return (
    <header
      className="anvs-hero anvs-dots relative overflow-hidden rounded-3xl px-6 py-10 shadow-lg sm:px-10 sm:py-14"
    >
      <div aria-hidden className="anvs-rays" />
      <div className="relative grid items-center gap-8 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-5">
          <p style={turn(0)} className="anvs-rise text-sm font-bold uppercase tracking-widest">
            Ragnarok Online Classic
          </p>
          <h1 style={turn(1)} aria-label="Anniversary 5TH" className="anvs-rise leading-none">
            <span aria-hidden className="block text-3xl font-black uppercase tracking-wide sm:text-4xl">
              Anniversary
            </span>
            <span aria-hidden className="flex items-end gap-2">
              <span className="anvs-glyph text-[8rem] font-black leading-[0.9] sm:text-[11rem]">5</span>
              <span className="mb-3 text-4xl font-black sm:mb-5 sm:text-6xl">TH</span>
            </span>
          </h1>
          <p style={turn(2)} className="anvs-rise text-lg font-semibold">
            ข้อมูลกิจกรรมฉลองครบรอบ 5 ปี
          </p>
          <nav style={turn(3)} aria-label="ไปยังหัวข้อ" className="anvs-rise flex flex-wrap gap-2 pt-1">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full border-2 border-(--anv-hero-fg) px-4 py-1.5 text-sm font-bold transition-colors hover:bg-(--anv-hero-fg) hover:text-(--anv-hero-solid) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--anv-hero-fg)"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
        <FloatingArt />
      </div>
    </header>
  );
}
