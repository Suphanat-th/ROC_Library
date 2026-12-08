import { Bone, Panel, SkeletonFrame, bones } from "@/components/Loader/Bone";

/** The shape of the Refine simulator: heading, the smith's stage with its buttons, then the setup and the summaries. */
export default function RefineSkeleton() {
  return (
    <SkeletonFrame className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:pt-8">
      <Bone className="mb-2 h-9 w-64 max-w-full" />
      <Bone className="mb-5 h-4 w-96 max-w-full" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-4">
          <Panel>
            <Bone className="h-72 sm:h-80" />
            <div className="flex flex-wrap gap-3">
              <Bone className="h-12 w-40" />
              <Bone className="h-12 w-32" />
              <Bone className="h-12 w-32" />
            </div>
          </Panel>
          <Panel>
            <Bone className="h-6 w-40" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {bones(4, (i) => (
                <Bone key={i} className="h-16" />
              ))}
            </div>
          </Panel>
        </div>
        <div className="space-y-4">
          {bones(3, (i) => (
            <Panel key={i}>
              <Bone className="h-6 w-32" />
              <Bone className="h-10" />
              <Bone className="h-10" />
            </Panel>
          ))}
        </div>
      </div>
    </SkeletonFrame>
  );
}
