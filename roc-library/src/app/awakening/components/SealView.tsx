"use client";

import { useEffect, useRef, useState } from "react";
import { PARTS } from "@/data/awakening";
import { whenIdle } from "@/utils/motion";
import type { SealScene } from "./sealScene";

/** The Seal over the guide's head: a three.js picture of the quest's progress. Pressing a Stone opens its part.
    three.js loads only after the page is shown and nothing waits for it; the box shows a plain glow until then. Under
    prefers-reduced-motion the picture stands still and changes only with the progress. It is a picture for the
    pointer only: the Stone rail beside it (which also names each colour) does the same for keyboard and screen reader.
    It has no box of its own: it fills its holder and hangs in the head's night. */
export default function SealView({ reached, onPick }: { reached: number; onPick: (index: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SealScene | null>(null);
  const reachedRef = useRef(reached);
  const draw = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState(-1);
  const done = reached >= PARTS.length;

  useEffect(() => {
    reachedRef.current = reached;
    scene.current?.setReached(reached);
    draw.current();
  }, [reached]);

  useEffect(() => {
    const el = canvas.current;
    const holder = box.current;
    if (!el || !holder) return;
    let alive = true;
    let frameId = 0;
    let onScreen = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cleanups: (() => void)[] = [];

    const loop = (time: number) => {
      frameId = 0;
      const s = scene.current;
      if (!s) return;
      s.frame(time, !still.matches);
      if (!still.matches && onScreen && !document.hidden) frameId = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!frameId) frameId = requestAnimationFrame(loop);
    };
    draw.current = wake;

    const cancelIdle = whenIdle(() => {
      import("./sealScene")
        .then(({ createSealScene }) => {
          if (!alive) return;
          const s = createSealScene(el);
          scene.current = s;
          const size = () => s.resize(holder.clientWidth, holder.clientHeight);
          size();
          const resized = new ResizeObserver(() => {
            size();
            wake();
          });
          resized.observe(holder);
          const seen = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            if (onScreen) wake();
          });
          seen.observe(holder);
          document.addEventListener("visibilitychange", wake);
          still.addEventListener("change", wake);
          cleanups.push(
            () => resized.disconnect(),
            () => seen.disconnect(),
            () => document.removeEventListener("visibilitychange", wake),
            () => still.removeEventListener("change", wake),
          );
          s.setReached(reachedRef.current);
          setReady(true);
          wake();
        })
        .catch(() => {
          /* no WebGL or the code did not load: the plain glow stays */
        });
    });

    return () => {
      alive = false;
      cancelIdle();
      if (frameId) cancelAnimationFrame(frameId);
      cleanups.forEach((c) => c());
      scene.current?.dispose();
      scene.current = null;
      draw.current = () => {};
    };
  }, []);

  const at = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, r };
  };

  return (
    <div
      ref={box}
      aria-hidden
      className="absolute inset-0 overflow-hidden"
    >
      <canvas
        ref={canvas}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"} ${
          hovered >= 0 ? "cursor-pointer" : ""
        }`}
        onPointerMove={(e) => {
          const s = scene.current;
          if (!s) return;
          const { x, y, r } = at(e);
          s.point((x / r.width) * 2 - 1, (y / r.height) * 2 - 1);
          const index = e.pointerType === "mouse" ? s.pick(x, y) : -1;
          s.hover(index);
          setHovered(index);
          draw.current();
        }}
        onPointerLeave={() => {
          scene.current?.point(0, 0);
          scene.current?.hover(-1);
          setHovered(-1);
          draw.current();
        }}
        onClick={(e) => {
          const s = scene.current;
          if (!s) return;
          const { x, y } = at(e);
          const index = s.pick(x, y);
          if (index >= 0) onPick(index);
        }}
      />
      {done && (
        <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-sm font-black tracking-widest text-[#ffe7a8]">
          ผนึกถูกปลดแล้ว
        </p>
      )}
    </div>
  );
}
