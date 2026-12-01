"use client";

import { useState } from "react";

/**
 * A whole-number box that lets the player clear and retype it: while it has focus it keeps what was typed, and on
 * leaving (or Enter) it hands over the number kept between `min` and `max`. `onCommit` may change the value again
 * (for example when a number would cost more points than are left); the box then shows what the page decided.
 */
export default function NumberBox({
  value,
  min,
  max,
  onCommit,
  label,
  className = "w-20",
  large = false,
}: {
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
  label: string;
  className?: string;
  /** A taller box with bigger digits, for a level that stands on its own. */
  large?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft !== null) {
      const typed = Number.parseInt(draft, 10);
      if (Number.isFinite(typed)) onCommit(Math.min(Math.max(typed, min), max));
    }
    setDraft(null);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      value={draft ?? String(value)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setDraft(event.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(null);
      }}
      className={`input input-bordered text-center font-bold tabular-nums ${large ? "h-14 text-3xl font-black" : "h-11 text-lg"} ${className}`}
    />
  );
}
