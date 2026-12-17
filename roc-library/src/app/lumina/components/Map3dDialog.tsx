"use client";

import { lazy, Suspense, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Rotate3d, X } from "lucide-react";
import type { MapPin } from "@/components/MapViewer/mapScene";
import type { LuminaMap } from "@/data/lumina";

const MapViewer = lazy(() => import("@/components/MapViewer/MapViewer"));

/** What to open in 3D: a map, with numbered pins where a step's NPCs stand. */
export interface View3d {
  title: string;
  map: LuminaMap;
  pins?: { x: number; y: number; label: string }[];
}

/** One map in 3D, in a window over the page. Only one map is drawn at a time. */
export default function Map3dDialog({
  view,
  onClose,
}: {
  view: View3d;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const { title, map, pins: marks } = view;

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, []);

  // the viewer wants the same array between renders
  const pins = useMemo<MapPin[]>(
    () =>
      (marks ?? []).map((m) => ({
        x: m.x,
        y: m.y,
        kind: "chest",
        label: m.label,
      })),
    [marks],
  );

  return createPortal(
    <dialog
      open
      aria-labelledby="lm-3d-title"
      className="modal modal-open"
      onClick={onClose}
    >
      <div
        className="lumina modal-box flex max-h-[94vh] w-[96vw] max-w-5xl flex-col gap-3 bg-(--lm-paper) p-4 text-(--lm-ink) sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <Rotate3d
            aria-hidden
            className="mt-1 h-6 w-6 shrink-0 text-(--lm-gold-ink)"
          />
          <div className="min-w-0 flex-1">
            <h2 id="lm-3d-title" className="text-lg font-bold leading-snug">
              {title}
            </h2>
            <p className="text-sm text-(--lm-muted)">
              {map.name} <span className="font-mono">({map.code})</span>
              {marks?.length
                ? ` · ${marks.map((m) => `หมุด ${m.label} ที่ ${m.x} ${m.y}`).join(", ")}`
                : null}
              {map.map3d && ` · โหลดประมาณ ${map.map3d}`}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="ปิด"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-(--lm-cream) focus-visible:outline-2 focus-visible:outline-(--lm-gold)"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="h-[68vh] min-h-72">
          <Suspense
            fallback={
              <p className="flex h-full items-center justify-center gap-3 rounded-2xl bg-(--lm-cream)">
                <span className="loading loading-spinner" aria-hidden />
                กำลังโหลดแมพ...
              </p>
            }
          >
            <MapViewer name={map.code} title={map.name} embedded pins={pins} />
          </Suspense>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
