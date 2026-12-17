
import { connection } from "next/server";
import { requireRole } from "@/lib/auth/roles";
import { AppHeader } from "@/components/app-header";

export default async function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { user } = await requireRole("patient");
  return (
    <div>
      <AppHeader title="ClinicQueue · Patient" email={user.email ?? ""} />
      <main className="mx-auto max-w-4xl p-4">{children}</main>
    </div>
  );
}