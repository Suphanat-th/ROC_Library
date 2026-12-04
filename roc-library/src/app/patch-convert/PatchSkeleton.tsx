import { Bone, Panel, SkeletonFrame, bones } from "@/components/Loader/Bone";

/** The shape of Patch Convert: heading, the item list and the chosen Item card on its board. */
export default function PatchSkeleton() {
  return (
    <SkeletonFrame className="px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <Bone className="h-9 w-56" />
        <Bone className="mb-6 mt-2 h-4 w-96 max-w-full" />
        <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
          <Panel>
            <Bone className="h-11" />
            <Bone className="h-9" />
            {bones(7, (i) => (
              <div key={i} className="flex items-center gap-3">
                <Bone className="size-10 shrink-0" />
                <Bone className="h-5 flex-1" />
              </div>
            ))}
          </Panel>
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between gap-3">
              <Bone className="h-8 w-64 max-w-full" />
              <Bone className="h-11 w-36" />
            </div>
            <Panel>
              <div className="flex flex-col gap-4 sm:flex-row">
                <Bone className="mx-auto h-52 w-40 shrink-0" />
                <div className="flex-1 space-y-3">
                  {bones(8, (i) => (
                    <Bone key={i} className="h-4" />
                  ))}
                </div>
              </div>
              <Bone className="h-16" />
            </Panel>
          </div>
        </div>
      </div>
    </SkeletonFrame>
  );
}
