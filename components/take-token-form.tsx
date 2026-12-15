"use client";

import { useActionState } from "react";
import { takeToken, type TokenState } from "@/app/patient/actions";
import { Button } from "@/components/ui/button";

export function TakeTokenForm({ clinicId }: { clinicId: string }) {
  const [state, formAction, pending] = useActionState<TokenState, FormData>(
    takeToken,
    {}
  );

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="clinicId" value={clinicId} />
      <Button type="submit" disabled={pending}>
        {pending ? "Getting your token..." : "Join today's queue"}
      </Button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-green-700">{state.success}</p>}
    </form>
  );
}