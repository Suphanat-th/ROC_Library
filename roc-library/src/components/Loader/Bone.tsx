/* Pieces of a Skeleton (see GLOSSARY): each Tool lays them out in its own shape. The light that crosses them keeps
   running even when reduced motion is asked for, so a waiting page never looks stuck. */

/** A whole page that is waiting holds the Arrival effect back; a `part` of a page that is already showing does not,
    and what takes its place comes in by itself (components/Arrival/ArrivalEffect.tsx reads `data-skeleton`). */
export function SkeletonFrame({ part = false, className, children }: { part?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div data-skeleton={part ? "part" : "page"} className={className} aria-busy="true">
      <span className="sr-only" role="status">กำลังโหลด...</span>
      <div aria-hidden>{children}</div>
    </div>
  );
}

export function Bone({ className = "" }: { className?: string }) {
  return <div className={`bone ${className}`} />;
}

export const bones = (count: number, draw: (i: number) => React.ReactNode) => Array.from({ length: count }, (_, i) => draw(i));

export function Panel({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`space-y-3 rounded-box border border-base-300 bg-base-100 p-4 ${className}`}>{children}</div>;
}
