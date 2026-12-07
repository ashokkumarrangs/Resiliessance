"use client";

import React, { use } from "react";
import { WorkScreen } from "@/components/v2/rs/WorkScreen";

export default function V2SquareShiftProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <WorkScreen mode="project" projectId={id} />;
}
