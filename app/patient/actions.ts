"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type TokenState = { error?: string; success?: string };

export async function takeToken(
  _prev: TokenState,
  formData: FormData
): Promise<TokenState> {
const clinicId = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
  .safeParse(formData.get("clinicId"));
  if (!clinicId.success) return { error: "Invalid clinic." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_token", {
    _clinic_id: clinicId.data,
  });

  if (error) {
    // P0001 = errors we raised ourselves with `raise exception`
    return {
      error:
        error.code === "P0001" ? error.message : "Could not create your token.",
    };
  }

  revalidatePath("/patient");
  return { success: `You are in the queue. Your token number is ${data.token_no}.` };
}