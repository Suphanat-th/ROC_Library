import Image from "next/image";

/* A Sidebar Tool's icon: a full-colour picture (public/assets/images/menu) in a hi-tech socket, a frame with its
   top-left and bottom-right corners cut, drawn in the section's colour (the tile points --color-primary at it).
   `icon` is the file's name: an SVG when it has no extension, else the file as named (e.g. a generated "costume.webp"). */
export function SidebarIcon({ icon, active = false }: { icon: string; active?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`menu-socket grid h-10 w-10 shrink-0 place-items-center md:h-13 md:w-13 squat:h-10 squat:w-10 ${active ? "menu-socket-active" : ""}`}
    >
      <Image src={`/assets/images/menu/${icon.includes(".") ? icon : `${icon}.svg`}`} alt="" width={38} height={38} unoptimized className="h-7 w-7 md:h-9.5 md:w-9.5 squat:h-7 squat:w-7" />
    </span>
  );
}
