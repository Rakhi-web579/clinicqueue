"use client";

import { useActionState } from "react";
import { setBreak, type DoctorState } from "@/app/doctor/actions";
import { Button } from "@/components/ui/button";

export function BreakToggle({ paused }: { paused: boolean }) {
  const [state, formAction, pending] = useActionState<DoctorState, FormData>(
    setBreak,
    {}
  );

  return (
    <form action={formAction} className="flex items-center gap-3">
      <input type="hidden" name="paused" value={String(!paused)} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {paused ? "End break" : "Take a break"}
      </Button>
      {paused && <span className="text-sm text-amber-700">Queue paused</span>}
      {state.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}