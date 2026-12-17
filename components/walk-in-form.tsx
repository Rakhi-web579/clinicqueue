"use client";

import { useActionState, useRef, useEffect } from "react";
import { registerWalkIn, type WalkInState } from "@/app/reception/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function WalkInForm() {
  const [state, formAction, pending] = useActionState<WalkInState, FormData>(
    registerWalkIn,
    {}
  );
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the fields after a successful token
  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Patient name</Label>
        <Input id="name" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Mobile number</Label>
        <Input id="phone" name="phone" inputMode="numeric" maxLength={10} required />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-green-700">{state.success}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Creating token..." : "Register and give token"}
      </Button>
    </form>
  );
}