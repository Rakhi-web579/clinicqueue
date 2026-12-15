import { requireRole } from "@/lib/auth/roles";
import { AppHeader } from "@/components/app-header";

export default async function ReceptionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireRole("receptionist");
  return (
    <div>
      <AppHeader title="ClinicQueue · Reception" email={user.email ?? ""} />
      <main className="mx-auto max-w-4xl p-4">{children}</main>
    </div>
  );
}