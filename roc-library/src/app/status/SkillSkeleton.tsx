import { Bone, SkeletonFrame, bones } from "@/components/Loader/Bone";

/** The Skill tree on its way: its class stages and the board, seven cells to a row. */
export default function SkillSkeleton() {
  return (
    <SkeletonFrame part className="sim-hud min-w-0 p-3 sm:p-5">
      <div className="space-y-3">
        <Bone className="h-7 w-32" />
        <div className="flex flex-wrap gap-2">
          {bones(3, (i) => (
            <Bone key={i} className="h-14 w-32" />
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {bones(21, (i) => (
            <Bone key={i} className="h-28" />
          ))}
        </div>
      </div>
    </SkeletonFrame>
  );
}
