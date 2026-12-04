import { Bone, Panel, SkeletonFrame, bones } from "@/components/Loader/Bone";

/** The shape of Random Scroll: the Scroll picker, the title, the strip and the controls. */
export default function ScrollSkeleton() {
  return (
    <SkeletonFrame className="mx-auto w-full max-w-5xl space-y-4 p-4">
      <div className="space-y-4">
        <Bone className="mx-auto h-14 w-full max-w-md" />
        <Bone className="mx-auto h-8 w-64 max-w-full" />
        <Panel>
          <div className="flex gap-1 overflow-hidden">
            {bones(9, (i) => (
              <Bone key={i} className="h-32 w-28 shrink-0" />
            ))}
          </div>
        </Panel>
        <Panel className="flex flex-wrap justify-center gap-3 !space-y-0">
          <Bone className="h-9 w-24" />
          <Bone className="h-9 w-32" />
          <Bone className="h-9 w-20" />
          <Bone className="h-9 w-20" />
        </Panel>
      </div>
    </SkeletonFrame>
  );
}
