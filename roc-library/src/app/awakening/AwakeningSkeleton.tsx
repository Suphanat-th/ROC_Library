import { Bone, SkeletonFrame } from "@/components/Loader/Bone";

/** The shape of the Awakening quest guide while the Member check runs: the head with its Seal and progress, then the five parts. */
export default function AwakeningSkeleton() {
  return (
    <SkeletonFrame className="mx-auto max-w-5xl space-y-6 px-3 py-5 sm:px-6 sm:py-8">
      <div className="grid gap-5 rounded-3xl bg-base-200 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_17rem] lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          <Bone className="h-4 w-56 max-w-full" />
          <Bone className="h-9 w-72 max-w-full sm:h-12" />
          <Bone className="h-4 w-full max-w-xl" />
          <div className="grid gap-3 pt-2 lg:grid-cols-[minmax(0,1fr)_14rem]">
            <div className="space-y-3 rounded-2xl bg-base-100 p-4">
              <Bone className="h-5 w-40" />
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Bone key={i} className="h-10 w-full" />
                ))}
              </div>
            </div>
            <Bone className="h-14 w-full rounded-2xl lg:h-full" />
          </div>
        </div>
        <Bone className="mx-auto aspect-square w-full max-w-64 rounded-full" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-box border border-base-300 bg-base-100 p-4">
            <Bone className="h-11 w-11 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bone className="h-3 w-32" />
              <Bone className="h-5 w-64 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonFrame>
  );
}
