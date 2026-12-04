/* The moves the Signature effects are made of (see GLOSSARY, docs/adr/0005). They are drawn by the browser itself
   (Web Animations), leave nothing behind on the element, and play even when reduced motion is asked for. An effect
   that answers something the player did lasts no more than 0.3 s. */

export const QUICK = 300;
export const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** A ring of light around something that has just changed. */
export function glow(el: Element, color = "var(--color-primary)", duration = QUICK) {
  el.animate(
    [
      { boxShadow: `0 0 0 4px ${color}, 0 0 28px ${color}` },
      { boxShadow: "0 0 0 0 transparent, 0 0 0 transparent" },
    ],
    { duration, easing: "ease-out" },
  );
}

/** "No": something shakes its head. */
export function shake(el: Element) {
  el.animate(
    [0, -10, 9, -6, 4, 0].map((x) => ({ translate: `${x}px 0` })),
    { duration: QUICK },
  );
}

/** Small marks thrown out from the middle of `from`. */
export function burst(from: Element, mark: string, count = 12) {
  const box = from.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("span");
    bit.textContent = mark;
    bit.setAttribute("aria-hidden", "true");
    bit.className = "effect-bit";
    bit.style.left = `${box.left + box.width / 2}px`;
    bit.style.top = `${box.top + box.height / 2}px`;
    document.body.appendChild(bit);
    const angle = (i / count) * Math.PI * 2;
    const reach = 46 + (i % 3) * 26;
    bit.animate(
      [
        { translate: "-50% -50%", scale: 0.4, opacity: 1 },
        { translate: `calc(-50% + ${Math.cos(angle) * reach}px) calc(-50% + ${Math.sin(angle) * reach - 20}px)`, scale: 1.2, opacity: 0 },
      ],
      { duration: QUICK, easing: "ease-out" },
    ).onfinish = () => bit.remove();
  }
}

/** Holds the animations still until `el` is scrolled to, then lets them go. Returns a way to call it all off. */
export function playWhenSeen(el: Element, animations: Animation[]): () => void {
  animations.forEach((animation) => animation.pause());
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    animations.forEach((animation) => animation.play());
  });
  observer.observe(el);
  return () => {
    observer.disconnect();
    animations.forEach((animation) => animation.cancel());
  };
}
