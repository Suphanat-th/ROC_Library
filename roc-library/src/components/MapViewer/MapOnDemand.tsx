"use client";

import { lazy, Suspense, useState, type ComponentProps, type ReactNode } from "react";
import type Viewer from "./MapViewer";

const MapViewer = lazy(() => import("./MapViewer"));

type Props = ComponentProps<typeof Viewer> & {
  /** About how much the map downloads, as the player reads it, such as "3 MB". */
  size: string;
  /** The waiting box's own look, for a page with a palette of its own (default: the Theme's). */
  tone?: { frame: string; button: string };
};

/**
 * A Map viewer that waits for the player to ask: neither the 3D code nor the map is loaded until the button is
 * pressed, so the page around it opens quickly on a slow connection.
 */
export default function MapOnDemand({ size, tone, ...viewer }: Props) {
  const [asked, setAsked] = useState(false);
  const frame = (children: ReactNode) => (
    <div className={viewer.embedded ? "flex h-full min-h-0 flex-col" : "mx-auto flex w-full max-w-6xl flex-col gap-4 p-4"}>
      {!viewer.embedded && <h1 className="text-2xl font-bold">{viewer.title}</h1>}
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl p-4 text-center ${
          tone?.frame ?? "border border-base-content/10 bg-base-300"
        } ${
          viewer.embedded ? "min-h-64 flex-1" : "h-[70vh] min-h-96"
        }`}
      >
        {children}
      </div>
    </div>
  );

  if (!asked) {
    return frame(
      <>
        <button type="button" className={tone?.button ?? "btn btn-primary btn-lg"} onClick={() => setAsked(true)}>
          แสดงแผนที่ 3D
        </button>
        <p className="text-sm opacity-70">โหลดข้อมูลประมาณ {size}</p>
      </>,
    );
  }
  return (
    <Suspense
      fallback={frame(
        <p className="flex items-center gap-3">
          <span className="loading loading-spinner" aria-hidden="true" />
          กำลังโหลดแมพ...
        </p>,
      )}
    >
      <MapViewer {...viewer} />
    </Suspense>
  );
}
