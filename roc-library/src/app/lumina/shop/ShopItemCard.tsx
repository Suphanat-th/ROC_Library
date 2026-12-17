"use client";

import { Check, HelpCircle, X } from "lucide-react";
import type { PatchItemsDto } from "@/types/patch";
import type { LuminaItem } from "@/data/lumina";
import type { MoveRules } from "@/data/luminaShop";
import ItemCard from "@/app/patch-convert/ItemCard";
import ITEMS from "@/data/luminaShopItems.json";

const GAME_TEXT = ITEMS as unknown as Record<string, PatchItemsDto>;

const RULES: { key: keyof MoveRules; label: string }[] = [
  { key: "drop", label: "Drop" },
  { key: "trade", label: "Trade" },
  { key: "storage", label: "Storage" },
  { key: "cart", label: "Cart" },
  { key: "sell", label: "Sell at NPC" },
  { key: "enchant", label: "Enchant" },
];

/** Move rules (see GLOSSARY) as the game's item cards draw them: one cell each, allowed, not allowed or unknown. */
export function MoveRulesRow({ rules }: { rules: MoveRules }) {
  return (
    <dl className="grid grid-cols-3 overflow-hidden rounded-2xl bg-base-100/90 text-center shadow-inner sm:grid-cols-6">
      {RULES.map(({ key, label }) => {
        const v = rules[key];
        return (
          <div key={key} className="border-base-300 p-2 not-last:border-r">
            <dt className="flex min-h-8 items-center justify-center text-xs leading-tight font-bold text-base-content/70">
              {label}
            </dt>
            <dd className="mt-1 flex justify-center">
              {v === null ? (
                <HelpCircle
                  className="h-6 w-6 text-base-content/40"
                  aria-label="ไม่ทราบ"
                />
              ) : v ? (
                <Check
                  className="h-6 w-6 stroke-3 text-[#1b8a3a]"
                  aria-label="ได้"
                />
              ) : (
                <X
                  className="h-6 w-6 stroke-3 text-[#d42a2a]"
                  aria-label="ไม่ได้"
                />
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** One item's Item card, as on Patch Convert (no banner, no download), with its Move rules under it. The game text
    is this patch's copy, kept with the page. */
export default function ShopItemCard({
  item,
  rules,
}: {
  item: LuminaItem;
  rules: MoveRules;
}) {
  const text = GAME_TEXT[item.id];
  if (!text) return null;
  const unknown = Object.values(rules).every((v) => v === null);
  return (
    <ItemCard
      id={`item-${item.id}`}
      item={text}
      image={
        <div className="flex items-center justify-center p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/assets/images/lumina/items/${item.picture ?? item.id}.png`}
            alt={`ภาพไอเท็ม ${item.name}`}
            width={150}
            height={200}
            loading="lazy"
            className="rounded-xl"
          />
        </div>
      }
      footer={
        <div className="space-y-1.5">
          <MoveRulesRow rules={rules} />
          {unknown && (
            <p className="rounded-xl bg-base-100/90 px-3 py-1.5 text-center text-xs font-bold text-base-content/80">
              ประกาศไม่มีการ์ดของไอเท็มนี้ ยังไม่ทราบว่าทำอะไรได้บ้าง
            </p>
          )}
        </div>
      }
    />
  );
}
