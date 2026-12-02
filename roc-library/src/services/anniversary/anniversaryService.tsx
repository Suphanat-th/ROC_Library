import { useEffect, useState } from "react";
import { PatchItemsDto } from "@/types/patch";
import type {
  AnniversaryRewardType,
  AnniversaryServer,
} from "@/types/anniversary";

export const ANNIVERSARY_SERVERS: {
  id: AnniversaryServer;
  name: string;
  /** folder name under /assets/images/anvs */
  imageDir: string;
}[] = [
  { id: "baphomet", name: "Baphomet", imageDir: "baphomet" },
  { id: "moonlight", name: "Moonlight", imageDir: "moonlight" },
];

/** What one exchange costs. */
export interface ExchangeCost {
  gachaTickets: number;
  zeny: number;
}

export type RewardBatchId = "phase1" | "phase2" | "gacha";

/** One batch of Anniversary rewards: the files it is read from, what an exchange costs and where it is done. */
export interface RewardBatch {
  id: RewardBatchId;
  /** the servers that have this batch */
  servers: AnniversaryServer[];
  /** the JSON file of a server's items, under /assets/json */
  file: (server: AnniversaryServer) => string;
  cost: ExchangeCost;
}

export const REWARD_BATCHES: RewardBatch[] = [
  {
    id: "phase1",
    servers: ["baphomet", "moonlight"],
    file: (server) => `anvs_reward_${server}.json`,
    cost: { gachaTickets: 1, zeny: 1_000_000 },
  },
  {
    id: "phase2",
    servers: ["baphomet", "moonlight"],
    file: (server) => `anvs_phase2_${server}.json`,
    cost: { gachaTickets: 1, zeny: 1_000_000 },
  },
  {
    id: "gacha",
    servers: ["baphomet"],
    file: (server) => `anvs_gacha_event_${server}.json`,
    cost: { gachaTickets: 2, zeny: 2_000_000 },
  },
];

const batchById = (id: RewardBatchId) => REWARD_BATCHES.find((b) => b.id === id)!;

/** One Reward type shown as its own section: it belongs to one batch. */
export interface RewardGroup {
  id: string;
  batch: RewardBatchId;
  name: string;
}

export const REWARD_GROUPS: RewardGroup[] = [
  { id: "headGear", batch: "phase1", name: "Header Gear" },
  { id: "accessory", batch: "phase1", name: "Accessory" },
  { id: "ancientWeapon", batch: "phase2", name: "Phase 2 · Ancient Weapon Set" },
  { id: "gachaMiddle", batch: "gacha", name: "Gacha Event · Middle" },
  { id: "gachaGarment", batch: "gacha", name: "Gacha Event · Garment" },
  { id: "gachaShoes", batch: "gacha", name: "Gacha Event · Shoes" },
];

/** The slot of each Gacha Event item, as the official table groups them (the item's own text does not always say). */
const GACHA_SLOT_IDS: Record<string, string[]> = {
  gachaMiddle: ["410173", "410162", "410181", "410164", "410153", "410204", "410250", "410237", "410305", "410374"],
  gachaGarment: [
    "480195", "480180", "480227", "480241", "480196", "480178", "480308", "480334",
    "480294", "480413", "480449", "480537", "480532", "480514", "480491", "480371",
  ],
  gachaShoes: ["470281", "470282"],
};

/** One [NFS] Gacha Ticket is worth this many World Fruit. */
export { WORLD_FRUIT_PER_TICKET } from "@/data/anniversary5thGuide";

/** Reads the "ประเภท : X" line of the item description: Headgear/Helm are Header Gear, anything else is Accessory. */
export function rewardTypeOf(item: PatchItemsDto): AnniversaryRewardType {
  const text = item.identifiedDescriptionName.join(" ");
  const kind = /ประเภท : (\S+)/.exec(text)?.[1] ?? "";
  return kind === "Headgear" || kind === "Helm" ? "headGear" : "accessory";
}

/** Which Reward type (section) a reward of a batch belongs to. */
export function rewardGroupId(batch: RewardBatchId, id: string, item: PatchItemsDto): string {
  if (batch === "phase1") return rewardTypeOf(item);
  if (batch === "phase2") return "ancientWeapon";
  return Object.keys(GACHA_SLOT_IDS).find((g) => GACHA_SLOT_IDS[g].includes(id)) ?? "gachaMiddle";
}

/** Tickets, Zeny and pieces for what the player picked; each reward costs what its own batch costs. */
export function exchangeTotals(
  picked: ReadonlyMap<string, number>,
  batchOf: Readonly<Record<string, RewardBatchId>>,
) {
  let pieces = 0;
  let tickets = 0;
  let zeny = 0;
  for (const [id, count] of picked) {
    const batch = batchOf[id];
    if (!batch) continue;
    const { cost } = batchById(batch);
    pieces += count;
    tickets += count * cost.gachaTickets;
    zeny += count * cost.zeny;
  }
  return { pieces, tickets, zeny };
}

/** Item name with its slot count, e.g. "[NFS] Heaven Cage [1]"; no suffix when it has no slot. */
export function rewardLabel(item: PatchItemsDto): string {
  return item.slotCount > 0
    ? `${item.identifiedDisplayName} [${item.slotCount}]`
    : item.identifiedDisplayName;
}

type RewardItems = Record<string, PatchItemsDto>;
const batchKey = (batch: RewardBatchId, server: AnniversaryServer) => `${batch}:${server}`;

/**
 * Loads the rewards of every batch of every server once, so switching server is instant
 * (no loading state) and warms the browser cache with the pictures. `items` joins the batches of the
 * chosen server; `batchOf` says which batch each item came from.
 */
export function useAnniversaryRewards(server: AnniversaryServer) {
  const [all, setAll] = useState<Record<string, RewardItems>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    for (const { id: serverId, imageDir } of ANNIVERSARY_SERVERS) {
      for (const batch of REWARD_BATCHES) {
        if (!batch.servers.includes(serverId)) continue;
        const key = batchKey(batch.id, serverId);
        fetch(`/assets/json/${batch.file(serverId)}`)
          .then((res) => {
            if (!res.ok) throw new Error("Failed to load JSON");
            return res.json();
          })
          .then((items: RewardItems) => {
            if (cancelled) return;
            setAll((prev) => ({ ...prev, [key]: items }));
            for (const itemId of Object.keys(items)) {
              new Image().src = `/assets/images/anvs/${imageDir}/${itemId}.bmp`;
            }
          })
          .catch((err) => {
            if (!cancelled) setErrors((prev) => ({ ...prev, [key]: err.message }));
          });
      }
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const mine = REWARD_BATCHES.filter((b) => b.servers.includes(server));
  const items: RewardItems = {};
  const batchOf: Record<string, RewardBatchId> = {};
  for (const batch of mine) {
    for (const [id, item] of Object.entries(all[batchKey(batch.id, server)] ?? {})) {
      items[id] = item;
      batchOf[id] = batch.id;
    }
  }
  const error = mine.map((b) => errors[batchKey(b.id, server)]).find(Boolean) ?? null;
  const loading = !error && mine.some((b) => !all[batchKey(b.id, server)]);
  return { items, batchOf, loading, error };
}

/** Where the pictures of the Guarantee machine's items are: /assets/images/anvs/guarantee/<item id>.bmp */
export const guaranteeImage = (id: string | number) => `/assets/images/anvs/guarantee/${id}.bmp`;

/** Loads the items that the Guarantee machine's keys can be traded for, once: [item id] → item. */
export function useGuaranteeItems() {
  const [items, setItems] = useState<Record<string, PatchItemsDto> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/assets/json/guarantee_anvs.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load JSON");
        return res.json();
      })
      .then((data: Record<string, PatchItemsDto>) => !cancelled && setItems(data))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, []);

  return { items: items ?? {}, loading: !items && !error, error };
}
