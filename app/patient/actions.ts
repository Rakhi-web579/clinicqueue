"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validators/common";

export type TokenState = { error?: string; success?: string };

function friendlyError(error: { code?: string; message: string }) {
  // P0001 = errors we raised ourselves with `raise exception`, so they are safe to show.
  return error.code === "P0001"
    ? error.message
    : "Something went wrong. Please try again.";
}

export async function takeToken(
  _prev: TokenState,
  formData: FormData
): Promise<TokenState> {
  const clinicId = idSchema.safeParse(formData.get("clinicId"));
  if (!clinicId.success) return { error: "Invalid clinic." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_token", {
    _clinic_id: clinicId.data,
  });
  if (error) return { error: friendlyError(error) };

  revalidatePath("/patient");
  return { success: `You are in the queue. Your token number is ${data.token_no}.` };
}

export async function bookSlot(
  _prev: TokenState,
  formData: FormData
): Promise<TokenState> {
  const clinicId = idSchema.safeParse(formData.get("clinicId"));
  if (!clinicId.success) return { error: "Invalid clinic." };

  const slot = new Date(String(formData.get("slot") ?? ""));
  if (Number.isNaN(slot.getTime())) return { error: "Please choose a time slot." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_token", {
    _clinic_id: clinicId.data,
    _type: "booked",
    _slot_time: slot.toISOString(),
  });
  if (error) return { error: friendlyError(error) };

  revalidatePath("/patient");
  return { success: `Slot booked. Your token number is ${data.token_no}.` };
}
export async function cancelToken(
  _prev: TokenState,
  formData: FormData
): Promise<TokenState> {
  const tokenId = idSchema.safeParse(formData.get("tokenId"));
  if (!tokenId.success) return { error: "Invalid token." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("patient_cancel_token", {
    _token_id: tokenId.data,
  });
  if (error) return { error: friendlyError(error) };

  revalidatePath("/patient");
  return { success: "Token cancelled." };
}