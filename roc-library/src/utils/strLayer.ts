import { createStrRenderer, type StrRenderer } from "@/utils/strEffect";

/** A WebGL canvas and the renderer on it, shared by every picture of that size. */
export interface StrLayer {
  canvas: HTMLCanvasElement;
  renderer: StrRenderer;
}

const layers = new Map<number, StrLayer | null>();

/**
 * The shared place STR effects are painted for a picture `size` pixels square. A page full of pictures (the Monster
 * database's cards) cannot give each its own WebGL canvas, since a browser allows only a handful at once: each picture
 * clears this canvas, paints its effects, copies the result onto its own canvas and moves on, all in one go. Null where
 * WebGL is not there, and the effects are then left out.
 */
export function strLayerOf(size: number): StrLayer | null {
  if (!layers.has(size)) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const renderer = createStrRenderer(canvas);
    layers.set(size, renderer ? { canvas, renderer } : null);
  }
  return layers.get(size) ?? null;
}
