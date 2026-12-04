"use client";

import { useLayoutEffect, useRef } from "react";
import { glow } from "@/utils/effects";

/* Signature effect of the Skill tree: a skill that gains a level flashes, and one that has just stopped being locked
   glows once. Only changes to cells already on the board count, so moving between stages lights nothing. */
export function useSkillMarks() {
  const scope = useRef<HTMLElement>(null);
  const seen = useRef(new Map<string, { level: number; state: string }>());

  useLayoutEffect(() => {
    const next = new Map<string, { level: number; state: string }>();
    scope.current?.querySelectorAll<HTMLElement>("[data-skill]").forEach((cell) => {
      const id = cell.dataset.skill!;
      const now = { level: Number(cell.dataset.level), state: cell.dataset.state! };
      next.set(id, now);
      const before = seen.current.get(id);
      const card = cell.firstElementChild;
      if (!before || !card) return;
      if (now.level > before.level) glow(card);
      else if (before.state === "locked" && now.state !== "locked") glow(card, "var(--color-success)");
    });
    seen.current = next;
  });

  return scope;
}
