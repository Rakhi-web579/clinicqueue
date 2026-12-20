"use client";

import { useActionState } from "react";
import { cancelToken, type TokenState } from "@/app/patient/actions";
import { Button } from "@/components/ui/button";

export function CancelTokenButton({ tokenId }: { tokenId: string }) {
  const [state, formAction, pending] = useActionState<TokenState, FormData>(
    cancelToken,
    {}
  );

  return (
    <form action={formAction} className="space-y-1">
      <input type="hidden" name="tokenId" value={tokenId} />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={(e) => {
          if (!window.confirm("Cancel your token?")) e.preventDefault();
        }}
      >
        {pending ? "Cancelling..." : "Cancel token"}
      </Button>
      {state.error && <p className="text-xs text-red-600">{state.error}</p>}
    </form>
  );
}