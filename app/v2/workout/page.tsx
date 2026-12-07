"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ScreenSkeleton } from "@/components/v2/ui";

function WorkoutRedirectInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const qs = searchParams.toString();
    router.replace(qs ? `/v2/workout/logger?${qs}` : "/v2/workout/logger");
  }, [router, searchParams]);

  return <ScreenSkeleton />;
}

export default function V2WorkoutIndexRedirect() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <WorkoutRedirectInner />
    </Suspense>
  );
}
