import { Bone, Panel, SkeletonFrame, bones } from "@/components/Loader/Bone";

/** The shape of the Cast calculator: heading, the Cast bar, the skill's own numbers and the four groups of reductions. */
export default function CastSkeleton() {
  return (
    <SkeletonFrame className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:pt-8">
      <Bone className="mb-4 h-9 w-64 max-w-full" />
      <div className="space-y-4">
        <Panel>
          <div className="flex justify-between gap-4">
            <Bone className="h-9 w-48 max-w-[40%]" />
            <Bone className="h-16 w-40 max-w-[45%]" />
          </div>
          <Bone className="h-14" />
          <Bone className="h-44" />
          <Bone className="h-8 w-2/3" />
        </Panel>
        <Panel>
          <Bone className="h-6 w-40" />
          <Bone className="h-12" />
        </Panel>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          {bones(4, (i) => (
            <Panel key={i}>
              <Bone className="h-6 w-24" />
              <Bone className="h-10" />
              <Bone className="h-10" />
              <Bone className="h-8 w-1/2" />
            </Panel>
          ))}
        </div>
      </div>
    </SkeletonFrame>
  );
}
