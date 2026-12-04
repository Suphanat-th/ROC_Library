import { Bone, SkeletonFrame } from "@/components/Loader/Bone";

/** The shape of a Member form, inside the Member pages' card: heading, two fields and the button. */
export default function MemberSkeleton() {
  return (
    <SkeletonFrame>
      <div className="space-y-4">
        <Bone className="h-8 w-56 max-w-full" />
        <Bone className="h-4 w-2/3" />
        <Bone className="h-12" />
        <Bone className="h-12" />
        <Bone className="h-12" />
      </div>
    </SkeletonFrame>
  );
}
