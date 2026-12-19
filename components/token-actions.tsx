"use client";

import { useActionState } from "react";
import { updateToken, type TokenActionState } from "@/app/reception/actions";
import { Button } from "@/components/ui/button";

type Action = "check_in" | "no_show" | "cancel";

const LABELS: Record<Action, string> = {
  check_in: "Check in",
  no_show: "No-show",
  cancel: "Cancel",
};

const CONFIRM: Partial<Record<Action, string>> = {
  no_show: "Mark this patient as a no-show?",
  cancel: "Cancel this token?",
};

export function TokenActions({
  tokenId,
  actions,
}: {
  tokenId: string;
  actions: Action[];
}) {
  const [state, formAction, pending] = useActionState<TokenActionState, FormData>(
    updateToken,
    {}
  );

  return (
    <form action={formAction} className="space-y-1">
      <input type="hidden" name="tokenId" value={tokenId} />
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            type="submit"
            name="action"
            value={a}
            size="sm"
            variant={a === "check_in" ? "default" : "outline"}
            disabled={pending}
            onClick={(e) => {
              const msg = CONFIRM[a];
              if (msg && !window.confirm(msg)) e.preventDefault();
            }}
          >
            {LABELS[a]}
          </Button>
        ))}
      </div>
      {state.error && <p className="text-xs text-red-600">{state.error}</p>}
    </form>
  );
}