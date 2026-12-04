import { Bone, SkeletonFrame } from "@/components/Loader/Bone";

/** The shape of the Monster database while its table is on the way: heading, search and filters, cards, detail panel. */
export default function MonsterSkeleton() {
  return (
    <SkeletonFrame className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:pt-8">
      <div className="mb-4">
        <Bone className="h-8 w-44 sm:h-9" />
        <Bone className="mt-2 h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="min-w-0 space-y-4">
          <div className="space-y-3 rounded-box border border-base-300 bg-base-100 p-3 sm:p-4">
            <Bone className="h-11 w-full" />
            {["w-56", "w-64", "w-80"].map((width) => (
              <div key={width} className="flex items-center gap-3">
                <Bone className="h-4 w-14" />
                <Bone className={`h-8 max-w-[calc(100%-5rem)] ${width}`} />
              </div>
            ))}
            <div className="border-t border-base-300 pt-3">
              <Bone className="h-10 w-64 max-w-full" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex flex-col items-center gap-1 rounded-box border border-base-300 bg-base-100 p-2">
                <Bone className="h-24 w-full" />
                <Bone className="h-5 w-3/4" />
                <Bone className="h-4 w-14" />
              </div>
            ))}
          </div>
        </div>
        <div className="hidden space-y-4 rounded-box border border-base-300 bg-base-100 p-4 lg:block">
          <Bone className="mx-auto h-64 w-64" />
          <Bone className="mx-auto h-7 w-40" />
          {Array.from({ length: 5 }, (_, i) => (
            <Bone key={i} className="h-5 w-full" />
          ))}
        </div>
      </div>
    </SkeletonFrame>
  );
}
