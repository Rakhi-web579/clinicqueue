"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/roles";
import { doctorActionSchema } from "@/lib/validators/doctor";

export type DoctorState = { error?: string };

// P0001 = errors we raised ourselves in SQL, so they are safe to show
function friendly(error: { code?: string; message: string }) {
  return error.code === "P0001"
    ? error.message
    : "Something went wrong. Please try again.";
}

export async function callNext(
  _prev: DoctorState,
  _formData: FormData
): Promise<DoctorState> {
  // The clinic comes from the server, never from the form
  const current = await getCurrentUser();
  if (!current || current.role !== "doctor" || !current.clinicId) {
    return { error: "Not allowed." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("doctor_call_next", {
    _clinic_id: current.clinicId,
  });
  if (error) return { error: friendly(error) };

  revalidatePath("/doctor");
  return {};
}

export async function updateConsult(
  _prev: DoctorState,
  formData: FormData
): Promise<DoctorState> {
  const parsed = doctorActionSchema.safeParse({
    tokenId: formData.get("tokenId"),
    action: formData.get("action"),
    notes: formData.get("notes") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("doctor_update_token", {
    _token_id: parsed.data.tokenId,
    _action: parsed.data.action,
    _notes: parsed.data.notes,
  });
  if (error) return { error: friendly(error) };

  revalidatePath("/doctor");
  return {};
}

// NEW: start or end the doctor's break
export async function setBreak(
  _prev: DoctorState,
  formData: FormData
): Promise<DoctorState> {
  const current = await getCurrentUser();
  if (!current || current.role !== "doctor" || !current.clinicId) {
    return { error: "Not allowed." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("doctor_set_break", {
    _clinic_id: current.clinicId,
    _paused: formData.get("paused") === "true",
  });
  if (error) return { error: friendly(error) };

  revalidatePath("/doctor");
  return {};
}