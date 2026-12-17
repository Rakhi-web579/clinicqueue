"use client";

import { useActionState } from "react";
import { bookSlot, type TokenState } from "@/app/patient/actions";
import { Button } from "@/components/ui/button";

type Slot = { value: string; label: string };

export function BookSlotForm({
  clinicId,
  slots,
}: {
  clinicId: string;
  slots: Slot[];
}) {
  const [state, formAction, pending] = useActionState<TokenState, FormData>(
    bookSlot,
    {}
  );

  if (slots.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No free slots left today.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="clinicId" value={clinicId} />
      <select
        name="slot"
        required
        defaultValue=""
        className="w-full rounded-md border bg-background px-3 py-2 text-sm"
      >
        <option value="" disabled>
          Choose a time
        </option>
        {slots.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Booking..." : "Book this slot"}
      </Button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-green-700">{state.success}</p>}
    </form>
  );
}