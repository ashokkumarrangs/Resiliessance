"use client";

import React, { use } from "react";
import { HabitBuilderScreen } from "@/components/v2/rs/HabitBuilderScreen";

export default function V2HabitEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <HabitBuilderScreen habitId={id} />;
}
