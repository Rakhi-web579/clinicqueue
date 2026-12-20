"use client";

import { useActionState } from "react";
import { updateConsult, type DoctorState } from "@/app/doctor/actions";
import { Button } from "@/components/ui/button";

export function ConsultControls({
  tokenId,
  status,
}: {
  tokenId: string;
  status: "called" | "in_consult";
}) {
  const [state, formAction, pending] = useActionState<DoctorState, FormData>(
    updateConsult,
    {}
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="tokenId" value={tokenId} />

      {status === "in_consult" && (
        <div className="space-y-1">
          <label htmlFor="notes" className="text-sm font-medium">
            Consultation notes
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={5}
            maxLength={2000}
            placeholder="Diagnosis, advice, prescription..."
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {status === "called" ? (
          <>
            <Button type="submit" name="action" value="start" disabled={pending}>
              Start consultation
            </Button>
            <Button
              type="submit"
              name="action"
              value="no_show"
              variant="outline"
              disabled={pending}
              onClick={(e) => {
                if (!window.confirm("Mark this patient as not here?")) {
                  e.preventDefault();
                }
              }}
            >
              Not here
            </Button>
          </>
        ) : (
          <Button type="submit" name="action" value="finish" disabled={pending}>
            Finish consultation
          </Button>
        )}
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}