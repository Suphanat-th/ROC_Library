"use client";

import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { onFrame } from "@/utils/frameLoop";
import { loadMonsterEffect, loadMonsterSprite, type EffectRef } from "@/utils/monsterSprite";
import { drawSpriteAction, measureSprite, type Bounds, type SpriteAsset } from "@/utils/spriteComposer";
import { strFrameAt, type StrEffect } from "@/utils/strEffect";
import { strLayerOf } from "@/utils/strLayer";

/** Pixel-art zoom for a 256 px box, before the monster's own size and the fit to the box; smaller boxes scale with it. */
const BASE_ZOOM = 1.5;
const BASE_BOX = 256;
/** The Monster poses every sprite is taken to hold (Idle to Die); the box is fitted to all of them so it never jumps. */
const NAMED_ACTIONS = 40;

interface MonsterPictureProps {
  /** File name of the sprite, or null when the monster has none. */
  sprite: string | null;
  /** Drawing scale of the sprite, or null for 1. */
  size: number | null;
  /** The old GIF, drawn when the sprite cannot be had. */
  gif: string | null;
  /** The Monster effects the game has a file for. */
  effects: EffectRef[];
  /** The Monster pose to play (Idle 0, Walk 1, Attack 2, Hit 3, Die 4, then the special ones). */
  pose: number;
  /** The direction, 0 facing the viewer, turning clockwise. */
  direction: number;
  alt: string;
  /** Side of the square the monster is drawn in, in CSS pixels. */
  box: number;
  /** Load and play only while on screen (the cards of the list); the details panel is always on. */
  lazy?: boolean;
}

const union = (a: Bounds | null, b: Bounds | null): Bounds | null =>
  !a || !b
    ? (a ?? b)
    : { minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) };

// What the picture needs of a sprite, worked out once however many cards draw it: the area of the named poses in every
// direction, and of each other action as it is asked for.
const named = new WeakMap<SpriteAsset, Bounds | null>();
const others = new WeakMap<SpriteAsset, Map<number, Bounds | null>>();
function boundsOf(asset: SpriteAsset, action: number): Bounds | null {
  if (!named.has(asset)) {
    let all: Bounds | null = null;
    for (let a = 0; a < Math.min(NAMED_ACTIONS, asset.act.actions.length); a++) all = union(all, measureSprite(asset, a));
    named.set(asset, all);
  }
  if (action < NAMED_ACTIONS) return named.get(asset) ?? null;
  const cache = others.get(asset) ?? new Map<number, Bounds | null>();
  others.set(asset, cache);
  if (!cache.has(action)) cache.set(action, measureSprite(asset, action));
  return union(named.get(asset) ?? null, cache.get(action) ?? null);
}

const NO_EFFECTS: StrEffect[] = [];

/**
 * The monster drawn from the game's own sprite playing a Monster pose, looping on the .act's timing, with the Monster
 * effects the game has a file for; the same picture large or small. In a list it asks for the sprite only once it has
 * scrolled into view and plays only while it is in view. A pose the sprite does not hold plays Idle. Where the sprite
 * cannot be had the GIF stands in, and with no GIF a placeholder, without a word about it.
 */
export default function MonsterPicture({ sprite, size, gif, effects, pose, direction, alt, box, lazy = false }: MonsterPictureProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [onScreen, setOnScreen] = useState(!lazy);
  const [seen, setSeen] = useState(!lazy);
  const [loaded, setLoaded] = useState<{ sprite: string; asset: SpriteAsset } | null>(null);
  const [loadedFx, setLoadedFx] = useState<{ of: EffectRef[]; list: StrEffect[] } | null>(null);
  const asset = loaded && loaded.sprite === sprite ? loaded.asset : null;
  const strs = loadedFx && loadedFx.of === effects ? loadedFx.list : NO_EFFECTS;

  useEffect(() => {
    const element = wrap.current;
    if (!lazy || !element) return;
    const observer = new IntersectionObserver(([entry]) => {
      setOnScreen(entry.isIntersecting);
      if (entry.isIntersecting) setSeen(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [lazy]);

  useEffect(() => {
    if (!sprite || !seen) return;
    let cancelled = false;
    loadMonsterSprite(sprite).then((result) => {
      if (!cancelled && result) setLoaded({ sprite, asset: result });
    });
    return () => {
      cancelled = true;
    };
  }, [sprite, seen]);

  // the effects are asked for once the picture has scrolled into view (a few small files shared by every monster that has them)
  useEffect(() => {
    if (!seen || effects.length === 0) return;
    let cancelled = false;
    Promise.all(effects.map(loadMonsterEffect)).then((results) => {
      if (!cancelled) setLoadedFx({ of: effects, list: results.filter((effect) => effect !== null) });
    });
    return () => {
      cancelled = true;
    };
  }, [seen, effects]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx || (!asset && strs.length === 0)) return;

    // a pose the sprite does not hold plays Idle, turned the same way; a direction it does not hold plays the first
    const wanted = pose * 8 + direction;
    const action = !asset ? 0 : asset.act.actions[wanted] ? wanted : asset.act.actions[direction] ? direction : 0;
    const frames = asset ? (asset.act.actions[action]?.frames.length ?? 0) : 1;
    if (!frames) return;
    const delay = asset ? asset.act.actions[action].delay : 1;

    const dpr = window.devicePixelRatio || 1;
    const side = Math.round(box * dpr);
    element.width = side;
    element.height = side;

    // fitted to the area of all the named poses so the picture does not wander; a big monster shrinks to fit the box
    const bounds = asset ? boundsOf(asset, action) : null;
    const wide = bounds ? bounds.maxX - bounds.minX : 1;
    const tall = bounds ? bounds.maxY - bounds.minY : 1;
    // small boxes (the cards) draw at the sprite's own pixels at least, so a small monster is not a speck
    const zoom = Math.max(1, (BASE_ZOOM * box) / BASE_BOX) * (size ?? 1);
    const scale = (asset ? Math.min(zoom, (box * 0.9) / Math.max(wide, 1), (box * 0.9) / Math.max(tall, 1)) : zoom) * dpr;
    // an effect with no monster under it stands a little below the middle, where feet would be
    const originX = side / 2 - (bounds ? ((bounds.minX + bounds.maxX) / 2) * scale : 0);
    const originY = bounds ? side / 2 - ((bounds.minY + bounds.maxY) / 2) * scale : side * 0.62;

    // the effects are painted on the shared WebGL canvas and copied over the monster
    const layer = strs.length ? strLayerOf(side) : null;
    const draw = (frame: number, elapsed: number) => {
      if (asset) drawSpriteAction(ctx, asset, action, frame, originX, originY, scale);
      else ctx.clearRect(0, 0, side, side);
      if (!layer) return;
      layer.renderer.clear();
      for (const effect of strs) layer.renderer.paint(effect, strFrameAt(effect, elapsed), originX, originY, scale);
      ctx.drawImage(layer.canvas, 0, 0);
    };
    draw(0, 0);

    // off screen gets the first frame only; the system's reduced-motion setting is deliberately not followed (the picture is the point of the page, as the GIF it replaces)
    if ((frames < 2 && !layer) || !onScreen) return;
    const start = performance.now();
    // a frame's own time can be a hair before the moment this started, so the time played is never below 0
    return onFrame((now) => {
      const played = Math.max(0, now - start);
      draw(Math.floor(played / delay) % frames, played);
    });
  }, [asset, strs, box, size, pose, direction, onScreen]);

  return (
    <div ref={wrap} className="flex shrink-0 items-center justify-center overflow-hidden" style={{ width: box, height: box }}>
      {asset || strs.length > 0 ? (
        <canvas ref={canvas} role="img" aria-label={alt} style={{ width: box, height: box }} />
      ) : gif ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={gif} alt={alt} loading={lazy ? "lazy" : undefined} className="max-h-full max-w-full object-contain" />
      ) : (
        <ImageOff aria-label={alt} role="img" className="text-base-content/30" style={{ width: box / 3, height: box / 3 }} />
      )}
    </div>
  );
}
