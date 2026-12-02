import { MONSTER_GIF_IDS } from "@/data/monsterGifIds";
import type { EffectRef, MonsterDetailEntry } from "@/utils/monsterSprite";

/** One monster of the Monster database: what the game's monster table says of it, and nothing more. */
export interface MonsterEntry {
  id: number;
  /** The job code made readable ("Zombie Dragon"); "ID 21936" when the game names no job. */
  name: string;
  job: string | null;
  sprite: string | null;
  size: number | null;
  effects: string[];
  /** The files of those effects the game has one for; the rest are only listed by their code. */
  effectFiles: EffectRef[];
  /** The codes among `effects` that have such a file (drawn on the picture). */
  drawnEffects: string[];
  /** How many Monster poses its sprite holds (eight directions each); 0 without a sprite. */
  poses: number;
  /** The address of the monster's old GIF, when it has one. */
  gif: string | null;
  /** Lower-case text the search looks in: name, ID, job code and sprite file. */
  haystack: string;
}

/** "JT_ZOMBIE_DRAGON" -> "Zombie Dragon". */
export function readableJob(job: string): string {
  return job
    .replace(/^JT_/, "")
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/** Every ID of the table, in ID order. */
export function buildMonsterList(table: Record<string, MonsterDetailEntry>, files: Record<string, EffectRef>): MonsterEntry[] {
  return Object.entries(table)
    .map(([key, detail]): MonsterEntry => {
      const id = Number(key);
      const name = detail.job ? readableJob(detail.job) : `ID ${id}`;
      return {
        id,
        name,
        job: detail.job,
        sprite: detail.sprite,
        size: detail.size,
        effects: detail.effects ?? [],
        effectFiles: (detail.effects ?? []).flatMap((code) => (files[code] ? [files[code]] : [])),
        drawnEffects: (detail.effects ?? []).filter((code) => files[code]),
        poses: Math.floor((detail.actions ?? 0) / 8),
        gif: MONSTER_GIF_IDS.has(id) ? `/assets/images/monsterDb/${id}.gif` : null,
        haystack: `${name} ${id} ${detail.job ?? ""} ${detail.sprite ?? ""}`.toLowerCase(),
      };
    })
    .sort((a, b) => a.id - b.id);
}

/** What a filter group lets through; a group with nothing picked lets everything through. */
export type Picture = "with" | "without";
export type Effects = "with" | "without";

export interface MonsterFilters {
  query: string;
  pictures: Picture[];
  effects: Effects[];
}

export const NO_FILTERS: MonsterFilters = { query: "", pictures: [], effects: [] };

export const hasFilters = (filters: MonsterFilters) =>
  filters.query.trim() !== "" || filters.pictures.length + filters.effects.length > 0;

const passes = (picked: string[], value: string) => picked.length === 0 || picked.includes(value);

export function filterMonsters(monsters: MonsterEntry[], filters: MonsterFilters): MonsterEntry[] {
  const query = filters.query.trim().toLowerCase();
  return monsters.filter(
    (monster) =>
      (query === "" || monster.haystack.includes(query)) &&
      passes(filters.pictures, monster.sprite ? "with" : "without") &&
      passes(filters.effects, monster.effects.length ? "with" : "without"),
  );
}

export type MonsterSort = "id" | "name";

export const SORT_LABEL: Record<MonsterSort, string> = {
  id: "ID",
  name: "ชื่อ",
};

/** Both sorts run from small to large (or A to Z); the list arrives in ID order, which breaks the ties. */
export function sortMonsters(monsters: MonsterEntry[], sort: MonsterSort): MonsterEntry[] {
  if (sort === "id") return monsters;
  return [...monsters].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
}

/** Adds the value to the group, or takes it out when it is already there. */
export const toggled = <T extends string>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

/** The Monster poses every sprite is taken to hold, in the order of its .act: the pose number times eight plus the direction. */
export const POSES = [
  { id: 0, label: "Idle" },
  { id: 1, label: "Walk" },
  { id: 2, label: "Attack" },
  { id: 3, label: "Hit" },
  { id: 4, label: "Die" },
] as const;

/** First pose number past the named ones; those are "special" poses, whose meaning is not known. */
export const FIRST_SPECIAL_POSE = POSES.length;

/** The eight directions of a sprite's actions, from the one facing the viewer, turning clockwise. */
export const DIRECTIONS = ["ใต้", "ตะวันตกเฉียงใต้", "ตะวันตก", "ตะวันตกเฉียงเหนือ", "เหนือ", "ตะวันออกเฉียงเหนือ", "ตะวันออก", "ตะวันออกเฉียงใต้"] as const;

export const poseName = (pose: number) => (pose < FIRST_SPECIAL_POSE ? POSES[pose].label : `ท่าพิเศษ ${pose - FIRST_SPECIAL_POSE + 1}`);
