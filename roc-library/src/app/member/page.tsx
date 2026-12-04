"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { checkMember } from "@/utils/memberAuth";
import MemberSkeleton from "./MemberSkeleton";

/** /member by itself has nothing to show: a signed-in Member goes home, anyone else to the sign-in page. */
export default function MemberIndexPage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    checkMember().then((state) => {
      if (!cancelled) router.replace(state === "signed-in" ? "/" : "/member/login");
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return <MemberSkeleton />;
}
