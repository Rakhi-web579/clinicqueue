import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "patient" | "receptionist" | "doctor";

export const homeForRole: Record<AppRole, string> = {
  patient: "/patient",
  receptionist: "/reception",
  doctor: "/doctor",
};

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: staff } = await supabase
    .from("clinic_staff")
    .select("role, clinic_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  const role: AppRole = staff ? staff.role : "patient";
  return { user, role, clinicId: staff?.clinic_id ?? null };
}

export async function requireRole(allowed: AppRole) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  if (current.role !== allowed) redirect(homeForRole[current.role]);
  return current;
}