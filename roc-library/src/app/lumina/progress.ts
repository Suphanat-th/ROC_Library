import { LUMINA_PROGRESS_KEY, STEPS } from "@/data/lumina";

/** The Reached step (see GLOSSARY): how many steps are done, from the first. An older save listed the ids done;
    the furthest of them counts, as the steps are done in order. Read only in the browser, after hydration. */
export const readReached = (): number => {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(LUMINA_PROGRESS_KEY) ?? "0",
    );
    const count = Array.isArray(saved)
      ? Math.max(
          0,
          ...saved.map((id) => STEPS.findIndex((s) => s.id === id) + 1),
        )
      : Number(saved);
    return Number.isInteger(count)
      ? Math.min(Math.max(count, 0), STEPS.length)
      : 0;
  } catch {
    return 0;
  }
};
