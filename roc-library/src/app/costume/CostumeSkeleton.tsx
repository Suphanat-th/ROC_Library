import { Bone, SkeletonFrame, bones } from "@/components/Loader/Bone";

/** The shape of the Costume simulator: the stage, the Pose row, the tabs and the grid of items under them. */
export default function CostumeSkeleton() {
  return (
    <SkeletonFrame className="mx-auto h-[calc(100dvh-4rem)] max-w-[40rem] overflow-hidden px-2 pt-2 sm:px-3">
      <div className="space-y-2">
        <Bone className="hidden h-12 w-72 sm:block" />
        <div className="bone mx-auto rounded-box" style={{ height: "min(clamp(180px, 30dvh, 520px), calc((100vw - 1rem) * 1.0313))", aspectRatio: "640 / 660" }} />
        <div className="flex justify-between gap-2">
          <Bone className="h-11 w-44" />
          <Bone className="h-11 w-36" />
        </div>
        <Bone className="h-11" />
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
          {bones(21, (i) => (
            <Bone key={i} className="aspect-square" />
          ))}
        </div>
      </div>
    </SkeletonFrame>
  );
}
