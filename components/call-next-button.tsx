"use client";

import { useActionState } from "react";
import { callNext, type DoctorState } from "@/app/doctor/actions";
import { Button } from "@/components/ui/button";

export function CallNextButton({ disabledReason }: { disabledReason?: string }) {
  const [state, formAction, pending] = useActionState<DoctorState, FormData>(
    callNext,
    {}
  );

  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" size="lg" disabled={!!disabledReason || pending}>
        {pending ? "Calling..." : "Call next patient"}
      </Button>
      {disabledReason && (
        <p className="text-sm text-muted-foreground">{disabledReason}</p>
      )}
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}