import { PatchItemsDto } from "@/types/patch";
import { CHANNEL_NAME, LOGO_SRC, useInlineSrc } from "./inlineImages";

/**
 * The Item card's heading: the channel's logo, the item name, and under it the channel's name
 * marked "ช่อง" so a player who does not know the name still reads it as a channel.
 */
export default function HeaderConvertPage({ item }: { item: PatchItemsDto }) {
  const logoSrc = useInlineSrc(LOGO_SRC);
  return (
    <h2 className="inline-flex w-fit max-w-full items-center gap-3 rounded-2xl bg-[#f7641a] py-2.5 pr-4 pl-2.5 text-white shadow-md @lg:gap-4 @lg:pr-6 @2xl:col-span-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="h-12 w-12 shrink-0 rounded-xl ring-2 ring-white/80 @lg:h-14 @lg:w-14"
        alt=""
        width={56}
        height={56}
        src={logoSrc}
      />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-xl leading-tight font-extrabold wrap-break-word @lg:text-3xl">
          {item.identifiedDisplayName}{" "}
          {!item.costume && item.slotCount > 0 && <span>[{item.slotCount}]</span>}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs leading-none font-semibold text-white/90 @lg:text-sm">
          <span className="rounded bg-white px-1.5 py-0.5 text-[0.7rem] font-bold text-[#d9520f] @lg:text-xs">ช่อง</span>{" "}
          {CHANNEL_NAME}
        </span>
      </span>
    </h2>
  );
}
