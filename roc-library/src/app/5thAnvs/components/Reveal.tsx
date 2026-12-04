"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** Slides its content up and fades it in the first time it scrolls into view (CSS, "anvs-reveal"). */
export default function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  /** seconds to wait, to stagger a row of them */
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.seen = "";
        observer.disconnect();
      },
      { rootMargin: "-80px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties = { transitionDelay: `${delay}s` };
  return (
    <div ref={ref} className="anvs-reveal" style={style}>
      {children}
    </div>
  );
}
