import { requireRole } from "@/lib/auth/roles";
import { AppHeader } from "@/components/app-header";
import { connection } from "next/server";
export default async function DoctorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { user } = await requireRole("doctor");
  return (
    <div>
      <AppHeader title="ClinicQueue · Doctor" email={user.email ?? ""} />
      <main className="mx-auto max-w-4xl p-4">{children}</main>
    </div>
  );
}