# Motion is written with GSAP, replacing framer-motion

The owner wants richer motion (a hi-tech opening of the Sidebar, with headings that scramble and lock) without making pages slower, so we move from framer-motion to GSAP and remove framer-motion. GSAP does the sequencing and text effects that plain CSS does badly, and its core is about 28 KB compressed (3.15.1, measured 2026-12-04). It is free to use under GreenSock's own "standard no charge" licence (https://gsap.com/standard-license), which is not an open-source licence like MIT; the owner accepts this.

## Considered options

- Keep framer-motion and add GSAP beside it: rejected, two libraries for one job.
- CSS only: kept for simple effects (the existing CSS animations and the Swiper slider stay), but not enough for the Sidebar opening.

## Consequences

- Where many things move at once, the movement stays CSS and GSAP does only what CSS cannot: tweening the 21 modules of the Sidebar from GSAP drew far fewer frames on a slowed-down phone (measured 2026-12-04), so the browser moves them and GSAP only scrambles the section headings.
- The Sidebar is on every page, so GSAP is loaded after the page is shown, never before it. Nothing already on screen may be hidden while waiting for it; if it has not arrived, the page simply does not animate.
- An entrance finishes within about 0.6 seconds, everything stays clickable while it runs, and on the home page each effect plays once per visit to the page.
- The short entrances (Sidebar, home page, MUAD, the Random Scroll prize cards) play even for a player whose device asks for reduced motion, because the owner's own PC has Windows animation effects switched off and would otherwise never see them. What keeps moving without end outside the Sidebar (MUAD's aura and ring, for example) still stops for that setting, and the 5th Anniversary page still respects it.
