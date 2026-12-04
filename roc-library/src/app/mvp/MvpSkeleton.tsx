import { Bone, SkeletonFrame } from "@/components/Loader/Bone";

/** The shape of the MVP Hunter until it can be drawn in the browser (it reads the player's saved Death times). */
export default function MvpSkeleton() {
  return (
    <SkeletonFrame className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-12">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="space-y-3">
            <Bone className="h-12 w-72 max-w-full" />
            <Bone className="h-6 w-96 max-w-full" />
            <Bone className="h-4 w-48" />
          </div>
          <Bone className="h-20 lg:w-96" />
        </div>
        <div className="space-y-4">
          <Bone className="h-8 w-48" />
          <Bone className="h-24" />
        </div>
        <div className="space-y-5">
          <Bone className="h-11" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-3 rounded-xl border border-base-300 bg-base-100 p-4">
                <div className="flex gap-4">
                  <Bone className="size-20 shrink-0 sm:size-24" />
                  <div className="flex-1 space-y-3">
                    <Bone className="h-7 w-1/2" />
                    <Bone className="h-5 w-2/3" />
                  </div>
                </div>
                <Bone className="h-12 w-52 max-w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonFrame>
  );
}
