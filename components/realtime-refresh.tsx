"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function RealtimeRefresh() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Wait 300 ms so a burst of changes causes just one refresh
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    };

    const channel = supabase
      .channel("queue-changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "clinics" },
        refresh
      )
      .subscribe();

    // Safety net in case the connection drops
    const fallback = setInterval(() => router.refresh(), 60000);

    return () => {
      clearTimeout(timer);
      clearInterval(fallback);
      supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}