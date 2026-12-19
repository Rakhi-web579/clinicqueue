"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/roles";
import { walkInSchema } from "@/lib/validators/walkin";
import { tokenActionSchema } from "@/lib/validators/token-action";
export type WalkInState = { error?: string; success?: string };

export async function registerWalkIn(
  _prev: WalkInState,
  formData: FormData
): Promise<WalkInState> {
  const parsed = walkInSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Re-check the role on the server. Never trust the page alone.
  const current = await getCurrentUser();
  if (!current || current.role !== "receptionist" || !current.clinicId) {
    return { error: "Not allowed." };
  }

  const supabase = await createClient();
  const { name, phone } = parsed.data;

  // 1. Reuse the patient if this phone number is already registered
  let patientId: string;
  const { data: existing } = await supabase
    .from("patients")
    .select("id")
    .eq("phone", phone)
    .limit(1)
    .maybeSingle();

  if (existing) {
    patientId = existing.id;
  } else {
    const { data: created, error: insertError } = await supabase
      .from("patients")
      .insert({ name, phone })
      .select("id")
      .single();
    if (insertError || !created) {
      return { error: "Could not register the patient." };
    }
    patientId = created.id;
  }

  // 2. Create the token through the safe database function
  const { data: token, error } = await supabase.rpc("create_token", {
    _clinic_id: current.clinicId,
    _patient_id: patientId,
  });
  if (error) {
    return {
      error:
        error.code === "P0001"
          ? error.message
          : "Could not create the token.",
    };
  }

  revalidatePath("/reception");
  return { success: `Token #${token.token_no} created for ${name}.` };
}
export type TokenActionState = { error?: string };

export async function updateToken(
  _prev: TokenActionState,
  formData: FormData
): Promise<TokenActionState> {
  const parsed = tokenActionSchema.safeParse({
    tokenId: formData.get("tokenId"),
    action: formData.get("action"),
  });
  if (!parsed.success) return { error: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reception_update_token", {
    _token_id: parsed.data.tokenId,
    _action: parsed.data.action,
  });

  if (error) {
    return {
      error:
        error.code === "P0001" ? error.message : "Could not update the token.",
    };
  }

  revalidatePath("/reception");
  return {};
}