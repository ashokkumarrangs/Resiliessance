"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ScreenSkeleton } from "@/components/v2/ui";

export default function V2PetsIndexRedirect() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("pet_profile")
        .select("id")
        .order("created_at", { ascending: true })
        .limit(1);
      if (!active) return;
      if (data && data.length > 0) {
        router.replace(`/v2/pets/pets/${data[0].id}`);
      } else {
        router.replace("/v2/pets/add");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  return <ScreenSkeleton />;
}
