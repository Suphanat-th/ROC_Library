"use client";

import { useEffect, useRef } from "react";
import { lockHeading } from "./lockHeading";

/** A title that locks in again each time `of` changes. Give the element `key={of}`, so every value gets a new one. */
export function useLockIn<T extends HTMLElement>(of: unknown, duration: number) {
  const ref = useRef<T>(null);
  useEffect(() => (ref.current ? lockHeading(ref.current, false, duration) : undefined), [of, duration]);
  return ref;
}
