import { loadSpriteAsset, type SpriteAsset } from "@/utils/spriteComposer";
import { loadStrEffect, type StrEffect } from "@/utils/strEffect";

/**
 * Sprites are under /assets/monster/ of the Asset host when one is set (NEXT_PUBLIC_ASSET_HOST), else of the site itself.
 * Under `npm run dev` they always come from the local public/assets/monster/ (copied from the game by hand, gitignored)
 * so they can be seen before they are on the Asset host.
 */
const BASE =
  process.env.NODE_ENV === "production"
    ? `${(process.env.NEXT_PUBLIC_ASSET_HOST ?? "").replace(/\/$/, "")}/assets/monster/`
    : "/assets/monster/";

/** One monster of public/assets/json/MonsterDetail.json, by its ID (the file is written from the game's client). */
export interface MonsterDetailEntry {
  /** The game's job code, such as JT_PORING; null for an ID the game's job table does not name. */
  job: string | null;
  /** File name of the monster's .spr and .act without the extension, or null when the game has none for it. */
  sprite: string | null;
  /** Drawing scale of the sprite, or null for 1. */
  size: number | null;
  /** Codes of the effects the client draws on the monster; empty for most. */
  effects: string[];
  /** How many actions the monster's .act holds (eight directions of each Monster pose), or null without a sprite. */
  actions: number | null;
}

/** Where the game's file of a Monster effect is, under fx/ of the sprites' folder (public/assets/json/MonsterEffects.json). */
export interface EffectRef {
  key: string;
  file: string;
}

let details: Promise<Record<string, MonsterDetailEntry> | null> | undefined;

/** The detail file, fetched once; null when it cannot be read. */
export function monsterDetails(): Promise<Record<string, MonsterDetailEntry> | null> {
  details ??= fetch("/assets/json/MonsterDetail.json")
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
  return details;
}

// One try per sprite for as long as the page lives (also when it failed): a 404 is not asked again.
const sprites = new Map<string, Promise<SpriteAsset | null>>();

/** The monster's sprite, or null when it cannot be loaded (no file on this host yet, or not a sprite). */
export function loadMonsterSprite(sprite: string): Promise<SpriteAsset | null> {
  let loading = sprites.get(sprite);
  if (!loading) {
    loading = loadSpriteAsset(BASE + sprite.toLowerCase()).catch(() => null);
    sprites.set(sprite, loading);
  }
  return loading;
}

let effectTable: Promise<Record<string, EffectRef>> | undefined;

/** Effect code -> its file, for the codes the game has a file for; empty when the table cannot be read. */
export function monsterEffectTable(): Promise<Record<string, EffectRef>> {
  effectTable ??= fetch("/assets/json/MonsterEffects.json")
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}));
  return effectTable;
}

const effects = new Map<string, Promise<StrEffect | null>>();

/** One effect file with its pictures, or null when they cannot be had; like the sprites, each is tried once. */
export function loadMonsterEffect({ key, file }: EffectRef): Promise<StrEffect | null> {
  const id = `${key}/${file}`;
  let loading = effects.get(id);
  if (!loading) {
    loading = loadStrEffect(`${BASE}fx/${key}`, file, true).catch(() => null);
    effects.set(id, loading);
  }
  return loading;
}
