import { Suspense } from "react";
import LoginForm from "./LoginForm";
import MemberSkeleton from "../MemberSkeleton";

export default function MemberLoginPage() {
  // useSearchParams needs a Suspense boundary in a static export.
  return (
    <Suspense fallback={<MemberSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}
