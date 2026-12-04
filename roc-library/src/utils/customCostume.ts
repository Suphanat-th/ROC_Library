/**
 * Loads a Custom Costume (see GLOSSARY): the pictures cut from a designer's .psd by scripts/make-custom-costume.py, laid
 * out as a sprite with one action for every pose and direction, so the character drawing code can place it like a Robe.
 * Its frames run on their own clock (the design's own timing), whatever the body does.
 */
import { ActAction, ActLayer, SPRFrame } from "@/types/visual";
import type { SpriteAsset } from "@/utils/spriteComposer";
import { costumeFileUrl } from "@/utils/costumePack";

interface View {
  file: string;
  width: number;
  height: number;
  /** Where the character's feet are inside a frame. */
  feetX: number;
  feetY: number;
}

interface Manifest {
  /** How long each frame stays on screen, in milliseconds. */
  frameMs: number[];
  columns: number;
  views: Record<string, View>;
}

/**
 * Where a file of a Custom Costume is read from. While developing it is this machine's own public/ folder, where
 * scripts/make-custom-costume.py writes it, so a design can be looked at before it is sent to the Asset host.
 */
export const customFileUrl = (path: string) => (process.env.NODE_ENV === "production" ? costumeFileUrl(path) : `/assets/costume/${path}`);

/** The same, with the costume's version, so a design that was made again is fetched afresh instead of from the Asset host's cache. */
const versionedUrl = (path: string, version?: number) => customFileUrl(version ? `${path}?v=${version}` : path);

/** The part of the clock the frames are counted in: every frame lasts a whole number of these, in milliseconds. */
const TICK_MS = 10;

/** The poses the simulator offers, by their type number: Idle (0), Walk (1), Sit (2). */
const POSE_COUNT = 3;
const SIT = 2;

/** Which view a direction shows, and whether it is turned round: the design has a front, a side, a back and a sitting view. */
const DIRECTION_VIEW: { view: string; mirror: boolean }[] = [
  { view: "front", mirror: false }, // 0 front
  { view: "front", mirror: false }, // 1 front-left
  { view: "side", mirror: false }, // 2 left
  { view: "back", mirror: false }, // 3 back-left
  { view: "back", mirror: false }, // 4 back
  { view: "back", mirror: false }, // 5 back-right
  { view: "side", mirror: true }, // 6 right
  { view: "front", mirror: false }, // 7 front-right
];

const cache = new Map<string, Promise<SpriteAsset>>();

async function loadView(key: string, view: View, columns: number, count: number, version?: number): Promise<SPRFrame[]> {
  const res = await fetch(versionedUrl(`cc/${key}/${view.file}`, version));
  if (!res.ok) throw new Error(`${res.status} ${view.file}`);
  const bitmap = await createImageBitmap(await res.blob());
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return Array.from({ length: count }, (_, i) => {
    const data = ctx.getImageData((i % columns) * view.width, Math.floor(i / columns) * view.height, view.width, view.height).data;
    return { width: view.width, height: view.height, pixels: new Uint8Array(0), rgba: new Uint8Array(data.buffer.slice(0)) };
  });
}

async function build(key: string, version?: number, only?: readonly string[]): Promise<SpriteAsset> {
  const res = await fetch(versionedUrl(`cc/${key}/manifest.json`, version));
  if (!res.ok) throw new Error(`${res.status} manifest`);
  const manifest = (await res.json()) as Manifest;
  const count = manifest.frameMs.length;

  const names = Object.keys(manifest.views).filter((name) => !only || only.includes(name));
  const pictures = await Promise.all(names.map((name) => loadView(key, manifest.views[name], manifest.columns, count, version)));
  const frames = pictures.flat();
  const firstOf = (name: string) => names.indexOf(name) * count;

  // One tick of the clock for each TICK_MS of a frame, so a frame that lasts longer is simply repeated.
  const ticks = manifest.frameMs.flatMap((ms, frame) => Array.from({ length: Math.max(1, Math.round(ms / TICK_MS)) }, () => frame));

  const actions: ActAction[] = [];
  for (let pose = 0; pose < POSE_COUNT; pose++) {
    for (let direction = 0; direction < 8; direction++) {
      const { view: name, mirror } = pose === SIT ? { view: "sit", mirror: false } : DIRECTION_VIEW[direction];
      // A view that was not asked for has no pictures: its actions draw nothing.
      if (!names.includes(name)) {
        actions.push({ delay: TICK_MS, frames: [] });
        continue;
      }
      const view = manifest.views[name];
      const base = firstOf(name);
      // The frame is drawn centred on the layer's place, so the feet land on the origin; a turned-round frame lands them on the other side.
      const centreX = Math.floor(view.width / 2);
      const layer = (frame: number): ActLayer => ({
        spriteIndex: base + frame,
        spriteType: 1,
        x: mirror ? view.feetX - centreX : centreX - view.feetX,
        y: Math.floor(view.height / 2) - view.feetY,
        mirror,
        color: [255, 255, 255, 255],
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
      });
      actions.push({ delay: TICK_MS, frames: ticks.map((frame) => ({ layers: [layer(frame)], anchors: [] })) });
    }
  }

  return { spr: { palette: new Uint8Array(1024), frames, indexedCount: 0 }, act: { actions } };
}

/**
 * The sprite of a Custom Costume, loaded once. `version` goes up whenever its pictures are made again. `only` names the
 * views to fetch ("front", "side", "back", "sit") for a page whose character never turns to the others.
 */
export function loadCustomCostume(key: string, version?: number, only?: readonly string[]): Promise<SpriteAsset> {
  const id = `${key}|${version ?? ""}|${only?.join() ?? ""}`;
  let found = cache.get(id);
  if (!found) {
    found = build(key, version, only);
    // A failed load is tried again next time rather than remembered.
    found.catch(() => cache.delete(id));
    cache.set(id, found);
  }
  return found;
}
