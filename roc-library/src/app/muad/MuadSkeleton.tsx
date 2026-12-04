import { Bone, SkeletonFrame, bones } from "@/components/Loader/Bone";

/** The shape of MUAD: the character in the middle with the equipment on both sides, on the page's own orange. */
export default function MuadSkeleton() {
  const pieces = (order: string) => (
    <div className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-1 ${order}`}>
      {bones(5, (i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-white/80 p-3">
          <Bone className="size-10 shrink-0" />
          <Bone className="h-5 flex-1" />
        </div>
      ))}
    </div>
  );
  return (
    <SkeletonFrame className="min-h-screen bg-[radial-gradient(circle_at_center,#ffb347_0%,#ff8c00_50%,#e65100_100%)] pb-16">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Bone className="mx-auto mb-6 h-8 w-56" />
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_minmax(18rem,24rem)_1fr]">
          <div className="flex flex-col items-center gap-5 lg:order-2">
            <Bone className="h-28 w-full max-w-sm" />
            <div className="bone aspect-square w-64 !rounded-full sm:w-80" />
            <Bone className="h-10 w-40" />
          </div>
          {pieces("lg:order-1")}
          {pieces("lg:order-3")}
        </div>
      </div>
    </SkeletonFrame>
  );
}
