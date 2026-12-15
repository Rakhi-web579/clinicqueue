import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser, homeForRole } from "@/lib/auth/roles";

export default async function DashboardRouter() {
  await connection();
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  redirect(homeForRole[current.role]);
}