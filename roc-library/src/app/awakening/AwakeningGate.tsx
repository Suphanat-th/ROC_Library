"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { checkMember } from "@/utils/memberAuth";
import AwakeningGuide from "./AwakeningGuide";
import AwakeningSkeleton from "./AwakeningSkeleton";

type Gate = "checking" | "open" | "closed";

const SIGN_IN = "/member/login?next=/awakening";

const isLocalhost = () => ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

/**
 * Opens the Awakening quest guide for a signed-in Member (and always on localhost). For now it is for Members only;
 * when it opens to everyone, replace this gate with the guide itself. A Key does not open it.
 */
export default function AwakeningGate() {
  const router = useRouter();
  const [gate, setGate] = useState<Gate>("checking");

  useEffect(() => {
    let cancelled = false;
    const decide = (next: Gate) => {
      if (!cancelled) setGate(next);
    };

    if (isLocalhost()) {
      decide("open");
      return;
    }

    checkMember()
      .then((member) => {
        if (member === "signed-in") return decide("open");
        if (member === "expired") return router.replace(`${SIGN_IN}&expired=1`);
        decide("closed");
      })
      .catch(() => decide("closed"));

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (gate === "checking") return <AwakeningSkeleton />;
  if (gate === "open") return <AwakeningGuide />;

  return (
    <main className="flex min-h-[50vh] items-center justify-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-bold">Awakening Quest</h1>
        <p className="mt-2 text-base-content/70">หน้านี้เปิดให้เฉพาะ Member ในตอนนี้</p>
        <p className="mt-4 text-sm">
          <Link prefetch={false} href={SIGN_IN} className="link">
            Member เข้าสู่ระบบ
          </Link>
        </p>
      </div>
    </main>
  );
}
