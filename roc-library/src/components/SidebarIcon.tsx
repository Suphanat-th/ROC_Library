/* Sidebar icons: a hi-tech HUD set, to match the menu around it (scan beam, mono labels, cut corners).

   Each icon is a 48-unit socket (a frame with two cut corners and two corner brackets) holding a glyph drawn on a
   24-unit grid. A glyph is drawn the way a HUD draws things: straight, mitred lines, no soft curves where a cut will
   do, in two voices:
   - the Tool's own colour (--color-primary of the tile): `body` (closed, lightly filled) and `details` (open lines);
   - one "hot" colour for the part that says what the Tool does (the lit door, the scan line, the reticle): `hot`,
     drawn brighter and with a glow, so the eye lands on it first.
   Glyphs not yet redrawn in this voice still carry `accents` (solid multi-colour parts from the earlier set) until
   the Tool's meaning is known and its glyph is redrawn. */

/** Hue names are the `--sec-*` tokens in globals.css (they follow the light and dark theme). */
type AccentHue = "sky" | "cyan" | "teal" | "green" | "lime" | "yellow" | "amber" | "orange" | "red" | "rose" | "pink" | "fuchsia" | "violet" | "indigo";
type Drawing = {
  body: string;
  details?: string;
  /** Solid colour parts of the earlier set. */
  accents?: { d: string; hue: AccentHue }[];
  /** The glowing part. `fill` washes it with its own colour too. */
  hot?: { d: string; hue: AccentHue; fill?: boolean }[];
};

const drawings = {
  /* Home Page: a house whose door is lit */
  home: {
    body: "M4.5 11.5 12 4.5l7.5 7V20h-15Z",
    details: "M2.5 12.5 12 3.5l9.5 9M16.5 7.2V4.5h2V9",
    hot: [{ d: "M10 20v-5h4v5Z", hue: "yellow", fill: true }],
  },
  muad: {
    body: "M16.4 3.6l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z",
    details: "M13.6 10 4.6 19M5.8 15.6l2.6 2.6M19.2 13.4v3M17.7 14.9h3",
    accents: [{ d: "M16.4 3.6l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z", hue: "yellow" }],
  },
  gift: {
    body: "M4.6 11.2h14.8v8.4a.9.9 0 0 1-.9.9h-13a.9.9 0 0 1-.9-.9Z",
    details:
      "M3.6 7.8h16.8v3.4H3.6ZM12 7.8v12.7M12 7.8C10.6 4.6 7.2 4.7 7.6 6.4c.3 1.2 2.6 1.4 4.4 1.4Zm0 0c1.4-3.2 4.8-3.1 4.4-1.4-.3 1.2-2.6 1.4-4.4 1.4Z",
    accents: [
      { d: "M10.8 7.8h2.4v12.7h-2.4Z", hue: "yellow" },
      { d: "M12 7.8C10.6 4.6 7.2 4.7 7.6 6.4c.3 1.2 2.6 1.4 4.4 1.4Zm0 0c1.4-3.2 4.8-3.1 4.4-1.4-.3 1.2-2.6 1.4-4.4 1.4Z", hue: "yellow" },
    ],
  },
  /* Central Laboratory: a flask of glowing liquid, in a dungeon where bosses spawn at random */
  flask: {
    body: "M9.5 3.5h5v6l5 9.5-1.5 2.5H6L4.5 19l5-9.5Z",
    details: "M8 3.5h8M10.5 11.5h.01M13 12.6h.01",
    hot: [{ d: "M7.2 14.5h9.6l2.7 4.5-1.5 2.5H6L4.5 19Z", hue: "cyan", fill: true }],
  },
  /* Monster x3: a horned face, its eyes lit, and a ×3 mark for the tripled EXP / Job */
  monster: {
    body: "M3 10 5.5 7 8 9h4l2.5-2 2.5 3v5.5L13.8 20H6.2L3 15.5Z",
    details: "M7.5 16.5h5",
    hot: [
      { d: "M5.8 12.2 8.4 13M14.2 12.2 11.6 13", hue: "yellow" },
      { d: "M13.8 3.5l2.8 2.8M16.6 3.5l-2.8 2.8M18.5 2.5h4v6h-4M19.7 5.5h2.8", hue: "yellow" },
    ],
  },
  /* Endless Tower: a tall tower of many floors, a beacon on top, a climb to the right */
  tower: {
    body: "M8 21V8l1.5-2.5h5L16 8v13Z",
    details: "M8 11h8M8 14h8M8 17h8M5 21h14",
    hot: [
      { d: "M12 5.5V1.5", hue: "cyan" },
      { d: "M18.5 14.5l2-2 2 2M18.5 18.5l2-2 2 2", hue: "cyan" },
    ],
  },
  /* MVP Hunter: a boss skull inside a hunter's reticle */
  skull: {
    body: "M7.8 10.5 9.5 6.8h5l1.7 3.7v3.2l-1.3 1.3V18H9.1v-3l-1.3-1.3Z",
    details: "M9.8 11.2h1.6M12.6 11.2h1.6M10.6 18v-1.5M13.4 18v-1.5",
    hot: [{ d: "M12 2.8a9.2 9.2 0 1 0 0 18.4 9.2 9.2 0 0 0 0-18.4ZM12 .5v4M12 19.5v4M.5 12h4M19.5 12h4", hue: "yellow" }],
  },
  /* The Flash Calc: a bolt with speed lines trailing behind */
  bolt: {
    body: "M13.5 2.5 5.5 13.5H11l-1.2 8 8.7-12h-5.7Z",
    hot: [{ d: "M1.5 8h3.5M1 12h2.5M2 16h3.5", hue: "cyan" }],
  },
  nest: {
    body: "M4 14.8h16c-.7 3.8-3.8 5.8-8 5.8s-7.3-2-8-5.8Z",
    details: "M7.4 12.4c-.4-2.8 2-3.8 3.4-2.4s2.4 2.8 4 1.6c1.4-1 1.5-2.8.3-4M15.6 5.8h.01",
    accents: [{ d: "M4 14.8h16c-.7 3.8-3.8 5.8-8 5.8s-7.3-2-8-5.8Z", hue: "amber" }],
  },
  toy: {
    body: "M4 9.6h16v9.2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z",
    details:
      "M7.6 9.6V7.8a1.1 1.1 0 0 1 1.1-1.1h.8a1.1 1.1 0 0 1 1.1 1.1v1.8M13.4 9.6V7.8a1.1 1.1 0 0 1 1.1-1.1h.8a1.1 1.1 0 0 1 1.1 1.1v1.8M8 14.2h8",
    accents: [
      { d: "M7.6 9.6V7.8a1.1 1.1 0 0 1 1.1-1.1h.8a1.1 1.1 0 0 1 1.1 1.1v1.8Z", hue: "red" },
      { d: "M13.4 9.6V7.8a1.1 1.1 0 0 1 1.1-1.1h.8a1.1 1.1 0 0 1 1.1 1.1v1.8Z", hue: "yellow" },
    ],
  },
  map: {
    body: "M3.8 6.6 9 4.8l6 2.1 5.2-1.8v12.5L15 19.4l-6-2.1-5.2 1.8Z",
    details: "M9 4.8v12.5M15 6.9v12.5",
    accents: [
      { d: "M3.8 6.6 9 4.8v12.5l-5.2 1.8Z", hue: "green" },
      { d: "M15 6.9l5.2-1.8v12.5L15 19.4Z", hue: "sky" },
      { d: "M12 8.6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z", hue: "red" },
    ],
  },
  ticket: {
    body: "M3.8 8.8a1 1 0 0 1 1-1h14.4a1 1 0 0 1 1 1V10a2.1 2.1 0 0 0 0 4.1v1.2a1 1 0 0 1-1 1H4.8a1 1 0 0 1-1-1v-1.2a2.1 2.1 0 0 0 0-4.1Z",
    details: "M14.6 8v1.5M14.6 11.3v1.5M14.6 14.6v1.5",
    accents: [{ d: "M8.6 9.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z", hue: "yellow" }],
  },
  scroll: {
    body: "M7.2 4.6h10a1.8 1.8 0 0 1 1.8 1.8v11.8a1.8 1.8 0 0 1-1.8 1.8H7.2Z",
    details:
      "M7.2 4.6C5.8 4.6 5 5.4 5 6.5s.7 1.8 1.8 1.8h.4M7.2 20c-1.3 0-2.2-.7-2.2-1.7M9.8 9.6h6M9.8 12.6h6M9.8 15.6h3.6",
    accents: [{ d: "M15.6 15.4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z", hue: "red" }],
  },
  heart: {
    body: "M12 20.2C6.2 16.2 3.6 12.9 3.6 9.5a4.3 4.3 0 0 1 8.4-1.4 4.3 4.3 0 0 1 8.4 1.4c0 3.4-2.6 6.7-8.4 10.7Z",
    details: "M6.9 9.6a2.1 2.1 0 0 1 1.8-2",
    accents: [
      { d: "M12 20.2C6.2 16.2 3.6 12.9 3.6 9.5a4.3 4.3 0 0 1 8.4-1.4 4.3 4.3 0 0 1 8.4 1.4c0 3.4-2.6 6.7-8.4 10.7Z", hue: "red" },
    ],
  },
  chat: {
    body: "M4 6.6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2h-6.4l-4 3.6v-3.6H6a2 2 0 0 1-2-2Z",
    details: "M8.4 9.6h7.2M8.4 12.6h4.4",
    accents: [{ d: "M19 2.8a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z", hue: "red" }],
  },
  palette: {
    body: "M12 3.8c-4.6 0-8.2 3.4-8.2 7.8s3.6 8.6 8.2 8.6c1.3 0 1.9-.8 1.9-1.6 0-1.4-1-1.6-1-2.8 0-1 .8-1.6 1.8-1.6h2.2c2 0 3.5-1.4 3.5-3.4 0-3.6-3.6-6.6-8.4-6.6Z",
    details: "M7.8 11h.01M10.2 7.6h.01M14.4 7.6h.01M17 10.8h.01",
    accents: [
      { d: "M7.8 9.6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z", hue: "red" },
      { d: "M10.2 6.2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z", hue: "yellow" },
      { d: "M14.4 6.2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z", hue: "sky" },
      { d: "M17 9.3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z", hue: "green" },
    ],
  },
  /* Cast Calculator: a casting circle with a triangle inside, and the cast filling round it */
  cast: {
    body: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
    details: "M12 7.2l4.6 8.4H7.4ZM12 1.2V3M12 21v1.8M1.2 12H3M21 12h1.8",
    hot: [{ d: "M12 3a9 9 0 0 1 8.46 5.92", hue: "yellow" }],
  },
  /* Monster database: a book of monsters, a lens lit over its page */
  bestiary: {
    body: "M5 3.5h11.5a1.5 1.5 0 0 1 1.5 1.5v5.5M5 3.5A1.5 1.5 0 0 0 3.5 5v13.5A1.5 1.5 0 0 0 5 20h6",
    details: "M7.5 8h7M7.5 11.5h4M5 20.5h6",
    hot: [{ d: "M16 12.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM18.6 18.1 21.5 21", hue: "orange" }],
  },
  /* Costume simulator: a shirt, with a scan line passing over it */
  shirt: {
    body: "M8.5 3.5 3 6.5l2 4.2 2.5-1.2v11h9v-11l2.5 1.2 2-4.2-5.5-3L12 6.5Z",
    hot: [{ d: "M2 14.5h20", hue: "cyan" }],
  },
  /* Patch Convert: a data file turned into a polished page (the sparkle) */
  package: {
    body: "M3 3.5h8.5l3 3V20.5H3Z",
    details: "M11.5 3.5v3h3M5.8 10h5.4M5.8 13h5.4M5.8 16h3.4",
    hot: [
      { d: "M19.5 5.2 20.8 8.7 22.8 10 20.8 11.3 19.5 14.8 18.2 11.3 16.2 10 18.2 8.7Z", hue: "pink", fill: true },
      { d: "M18.5 16.5 19.1 17.9 20.5 18.5 19.1 19.1 18.5 20.5 17.9 19.1 16.5 18.5 17.9 17.9Z", hue: "pink" },
    ],
  },
  /* Status & Skill: stat bars, in the colours the simulator gives its own stats */
  stats: {
    body: "M4.4 20v-6h3.6v6ZM10.2 20V8.4h3.6V20ZM16 20V4.4h3.6V20Z",
    details: "M3 20.6h18",
    accents: [
      { d: "M4.4 14h3.6v6H4.4Z", hue: "green" },
      { d: "M10.2 8.4h3.6V20h-3.6Z", hue: "yellow" },
      { d: "M16 4.4h3.6V20H16Z", hue: "red" },
    ],
  },
} satisfies Record<string, Drawing>;

export type SidebarIconName = keyof typeof drawings;

/* Draws the whole socket (48 units): frame, corner brackets and glyph. The tile that holds it must be a Tailwind
   `group` (hover and focus light the frame) and must set --color-primary to the Tool's colour. */
export function SidebarIcon({
  name,
  active = false,
  className = "h-12 w-12",
}: {
  name: SidebarIconName;
  active?: boolean;
  className?: string;
}) {
  const { body, details, accents, hot } = drawings[name] as Drawing;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      className={`${className} shrink-0 overflow-visible text-primary`}
    >
      {/* Frame: top-left and bottom-right corners cut */}
      <path
        d="M9 1H47V39L39 47H1V9Z"
        strokeWidth={1.5}
        className={`transition-colors motion-reduce:transition-none ${
          active ? "fill-primary/30 stroke-primary" : "fill-primary/12 stroke-primary/55 group-hover:stroke-primary group-focus-visible:stroke-primary"
        }`}
      />
      <path d="M40 1h7v7M1 40v7h7" fill="none" strokeWidth={2.5} strokeLinecap="square" className="stroke-primary" />

      {/* Glyph: 24-unit grid, drawn at 4/3 scale in the middle of the socket */}
      <g transform="translate(8 8) scale(1.3333)" strokeLinejoin="miter" strokeLinecap="square">
        {accents?.map((a, i) => (
          <path key={i} d={a.d} stroke="none" style={{ fill: `var(--sec-${a.hue})` }} fillOpacity={0.9} />
        ))}
        <g className="hud-glow" fill="none" stroke="currentColor" strokeWidth={1.4}>
          <path d={body} className={active ? "fill-primary/30" : "fill-primary/15"} />
          {details && <path d={details} />}
        </g>
        {hot?.map((h, i) => (
          <path
            key={i}
            d={h.d}
            className="hud-glow"
            fill={h.fill ? "currentColor" : "none"}
            fillOpacity={h.fill ? 0.5 : undefined}
            stroke="currentColor"
            strokeWidth={1.8}
            style={{ color: `var(--sec-${h.hue})` }}
          />
        ))}
      </g>
    </svg>
  );
}
