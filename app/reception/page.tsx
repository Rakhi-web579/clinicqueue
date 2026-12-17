import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/roles";
import { WalkInForm } from "@/components/walk-in-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export default async function ReceptionHome() {
  const { clinicId } = await requireRole("receptionist");
  const supabase = await createClient();

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const { data: tokens } = await supabase
    .from("tokens")
    .select("id, token_no, type, slot_time, status, patients(name, phone)")
    .eq("clinic_id", clinicId!)
    .eq("token_date", today)
    .order("token_no");

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>New walk-in</CardTitle>
        </CardHeader>
        <CardContent>
          <WalkInForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s tokens ({tokens?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {tokens?.length ? (
            tokens.map((t) => (
              <div key={t.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">
                    #{t.token_no} · {t.patients?.[0]?.name ?? "Unknown patient"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t.type === "booked" && t.slot_time
                      ? `Booked ${formatTime(t.slot_time)}`
                      : "Walk-in"}
                  </p>
                </div>
                <Badge>{t.status.replace("_", " ")}</Badge>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No tokens yet today.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}