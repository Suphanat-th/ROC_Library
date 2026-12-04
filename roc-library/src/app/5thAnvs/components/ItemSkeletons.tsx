import { Bone, SkeletonFrame, bones } from "@/components/Loader/Bone";

const card = (i: number) => (
  <div key={i} className="flex flex-col items-center gap-2 rounded-xl bg-base-100 p-3">
    <Bone className="size-20" />
    <Bone className="h-4 w-4/5" />
    <Bone className="h-8 w-full" />
  </div>
);

/** The Anniversary rewards on their way: a Reward type's title and search, then its cards. */
export function RewardsSkeleton() {
  return (
    <SkeletonFrame part className="space-y-4">
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between gap-3">
          <Bone className="h-9 w-48" />
          <Bone className="h-9 w-64 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{bones(8, card)}</div>
      </div>
    </SkeletonFrame>
  );
}

/** A Garantee Gacha's items on their way: the grade SS group and the grade S group. */
export function GuaranteeSkeleton() {
  return (
    <SkeletonFrame part>
      <div className="space-y-4">
        {bones(2, (group) => (
          <div key={group} className="overflow-hidden rounded-2xl border-2 border-base-300 bg-base-200">
            <Bone className="h-14 !rounded-none" />
            <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-5">{bones(5, card)}</div>
          </div>
        ))}
      </div>
    </SkeletonFrame>
  );
}
