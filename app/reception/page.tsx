import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/roles";
import { WalkInForm } from "@/components/walk-in-form";
import { TokenActions } from "@/components/token-actions";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge"
export const metadata = { title: "Reception" };
type Action = "check_in" | "no_show" | "cancel";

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
    .select(
      "id, token_no, type, slot_time, status, checked_in_at, queue_key, patients(name, phone)"
    )
    .eq("clinic_id", clinicId!)
    .eq("token_date", today)
    .order("queue_key", { ascending: true });

  // Always give each token ONE patient object, whether Supabase types the join
  // as an array or as an object.
  const all = (tokens ?? []).map((t) => ({
    ...t,
    patient: Array.isArray(t.patients) ? t.patients[0] : t.patients,
  }));

  const ACTIVE = ["waiting", "called", "in_consult"];

  // 1. Arrived and active: the real queue, already sorted by queue_key
  const live = all.filter((t) => ACTIVE.includes(t.status) && t.checked_in_at);

  // 2. Booked but not here yet, soonest slot first
  const expected = all
    .filter((t) => t.status === "waiting" && !t.checked_in_at)
    .sort((a, b) => (a.slot_time ?? "").localeCompare(b.slot_time ?? ""));

  // 3. Finished for today
  const finished = all.filter((t) => !ACTIVE.includes(t.status));

  function actionsFor(t: (typeof all)[number]): Action[] {
    if (t.status === "waiting" && !t.checked_in_at)
      return ["check_in", "no_show", "cancel"];
    if (t.status === "waiting") return ["no_show", "cancel"];
    if (t.status === "called") return ["no_show"];
    return [];
  }

  return (
    <div className="space-y-6">
     <RealtimeRefresh />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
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
              <CardTitle>Expected today ({expected.length})</CardTitle>
              <p className="text-sm text-muted-foreground">
                Booked patients who have not arrived yet.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {expected.length ? (
                expected.map((t) => (
                  <div
                    key={t.id}
                    className="space-y-2 border-b pb-3 last:border-0"
                  >
                    <p className="font-medium">
                      #{t.token_no} · {t.patient?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Slot {t.slot_time ? formatTime(t.slot_time) : "-"} ·{" "}
                      {t.patient?.phone}
                    </p>
                    <TokenActions tokenId={t.id} actions={actionsFor(t)} />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No pending bookings.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Live queue ({live.length})</CardTitle>
              <p className="text-sm text-muted-foreground">
                In the order patients will be seen.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {live.length ? (
                live.map((t, i) => (
                  <div
                    key={t.id}
                    className="space-y-2 border-b pb-3 last:border-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">
                          {i + 1}. #{t.token_no} · {t.patient?.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t.type === "booked" && t.slot_time
                            ? `Booked ${formatTime(t.slot_time)}`
                            : "Walk-in"}{" "}
                          · {t.patient?.phone}
                        </p>
                      </div>
                     <StatusBadge status={t.status} />
                    </div>
                    <TokenActions tokenId={t.id} actions={actionsFor(t)} />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Nobody is waiting.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Finished ({finished.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {finished.length ? (
                finished.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <span>
                      #{t.token_no} · {t.patient?.name}
                    </span>
                    <Badge variant="outline">{t.status.replace("_", " ")}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Nothing yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}