import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/roles";
import { CallNextButton } from "@/components/call-next-button";
import { ConsultControls } from "@/components/consult-controls";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BreakToggle } from "@/components/break-toggle";
import { StatusBadge } from "@/components/status-badge";
	export const metadata = { title: "Doctor" };
// Supabase may type a joined row as an object or as a one-item array
function one<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function ageFrom(dob: string | null) {
  if (!dob) return null;
  return Math.floor(
    (Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600 * 1000)
  );
}

export default async function DoctorHome() {
  const { user, clinicId } = await requireRole("doctor");
  const supabase = await createClient();
const { data: clinic } = await supabase
  .from("clinics")
  .select("queue_paused")
  .eq("id", clinicId!)
  .single();
const paused = clinic?.queue_paused ?? false;
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
  const startOfDay = `${today}T00:00:00+05:30`;

  const [{ data: current }, { data: waiting }, { data: seenToday }] =
    await Promise.all([
      // The patient this doctor is currently handling (if any)
      supabase
        .from("tokens")
        .select(
          "id, token_no, status, called_at, patients(id, name, phone, dob, gender)"
        )
        .eq("clinic_id", clinicId!)
        .eq("called_by", user.id)
        .eq("token_date", today)
        .in("status", ["called", "in_consult"])
        .limit(1)
        .maybeSingle(),

      // Arrived patients still waiting, in queue order
      supabase
        .from("tokens")
        .select("id, token_no, type, slot_time, patients(name)")
        .eq("clinic_id", clinicId!)
        .eq("token_date", today)
        .eq("status", "waiting")
        .not("checked_in_at", "is", null)
        .order("queue_key", { ascending: true }),

      // This doctor's finished consultations today
      supabase
        .from("visits")
        .select("duration_min")
        .eq("clinic_id", clinicId!)
        .eq("doctor_id", user.id)
        .gte("started_at", startOfDay)
        .not("ended_at", "is", null),
    ]);

  const patient = one(current?.patients);

  // Earlier finished visits of the current patient
  const { data: history } = patient
    ? await supabase
        .from("visits")
        .select("started_at, notes")
        .eq("patient_id", patient.id)
        .not("ended_at", "is", null)
        .order("started_at", { ascending: false })
        .limit(3)
    : { data: [] };

  const waitingList = (waiting ?? []).map((t) => ({
    ...t,
    patient: one(t.patients),
  }));

  const durations = (seenToday ?? [])
    .map((v) => Number(v.duration_min))
    .filter((n) => !Number.isNaN(n));
  const avg = durations.length
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : null;

  const age = ageFrom(patient?.dob ?? null);

  return (
    <div className="space-y-6">
      <RealtimeRefresh />
<BreakToggle paused={paused} />
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-2xl font-bold">{waitingList.length}</p>
            <p className="text-xs text-muted-foreground">Waiting</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-2xl font-bold">{durations.length}</p>
            <p className="text-xs text-muted-foreground">Seen today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-2xl font-bold">
              {avg !== null ? `${avg.toFixed(1)} min` : "-"}
            </p>
            <p className="text-xs text-muted-foreground">Average consult</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current patient</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {current && patient ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xl font-semibold">
                    #{current.token_no} · {patient.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {[
                      age !== null ? `${age} yrs` : null,
                      patient.gender,
                      patient.phone,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              <StatusBadge status={current.status} />
              </div>

              {history && history.length > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-medium">Previous visits</p>
                  {history.map((v, i) => (
                    <p key={i} className="text-sm text-muted-foreground">
                      {formatDate(v.started_at)}:{" "}
                      {v.notes ?? "No notes recorded"}
                    </p>
                  ))}
                </div>
              )}

              <ConsultControls
                tokenId={current.id}
                status={current.status as "called" | "in_consult"}
              />
            </>
          ) : (
          <CallNextButton
  disabledReason={
    paused
      ? "The queue is paused (break)."
      : waitingList.length === 0
        ? "Nobody is waiting."
        : undefined
  }
/>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Waiting ({waitingList.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {waitingList.length ? (
            waitingList.map((t, i) => (
              <div
                key={t.id}
                className="flex items-center justify-between text-sm"
              >
                <span>
                  {i + 1}. #{t.token_no} · {t.patient?.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t.type === "booked" && t.slot_time
                    ? `Booked ${formatTime(t.slot_time)}`
                    : "Walk-in"}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No patients waiting.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}