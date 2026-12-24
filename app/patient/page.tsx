import { createClient } from "@/lib/supabase/server";
import { TakeTokenForm } from "@/components/take-token-form";
import { BookSlotForm } from "@/components/book-slot-form";
import { CancelTokenButton } from "@/components/cancel-token-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WaitEstimate } from "@/components/wait-estimate";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { StatusBadge } from "@/components/status-badge";
import Link from "next/link";
export const metadata = { title: "My queue" };
const ACTIVE = ["waiting", "called", "in_consult"];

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

export default async function PatientHome() {
  const supabase = await createClient();

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  // Current time in India as "HH:MM", used for the closed-clinic notice
  const nowHM = new Date().toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  });

  const [{ data: patient }, { data: clinics }, { data: tokens }] =
    await Promise.all([
      supabase.from("patients").select("name").limit(1).maybeSingle(),
      supabase
        .from("clinics")
        .select("id, name, address, opens_at, closes_at, queue_paused"),
      supabase
        .from("tokens")
        .select("id, token_no, type, slot_time, status, clinics(name)")
        .eq("token_date", today)
        .order("created_at", { ascending: false }),
    ]);

  const hasActive = (tokens ?? []).some((t) => ACTIVE.includes(t.status));

  const slotEntries = await Promise.all(
    (clinics ?? []).map(async (c) => {
      const { data } = await supabase.rpc("get_available_slots", {
        _clinic_id: c.id,
      });
      const slots = (data ?? []).map((r: { slot: string }) => ({
        value: r.slot,
        label: formatTime(r.slot),
      }));
      return [c.id, slots] as const;
    })
  );
  const slotsByClinic = Object.fromEntries(slotEntries);

  return (
        <div className="space-y-6">
          <RealtimeRefresh />
    <div className="flex items-center justify-between">
  <h2 className="text-xl font-semibold">
    Welcome, {patient?.name ?? "patient"}
  </h2>
  <Link
    href="/patient/history"
    className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
  >
    Visit history
  </Link>
</div>

      <section className="space-y-3">
        <h3 className="font-medium">Your tokens today</h3>
        {tokens?.length ? (
          tokens.map((t) => (
            <Card key={t.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-3xl font-bold">#{t.token_no}</p>
                    <p className="text-sm text-muted-foreground">
                      {one(t.clinics)?.name}
                      {t.type === "booked" && t.slot_time
                        ? ` · booked for ${formatTime(t.slot_time)}`
                        : " · walk-in"}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
                                {t.status === "waiting" && (
                  <>
                    <WaitEstimate tokenId={t.id} />
                    <CancelTokenButton tokenId={t.id} />
                  </>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            You have no token today.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-medium">Clinics</h3>
        {clinics?.map((c) => {
          const closed =
            nowHM < c.opens_at.slice(0, 5) || nowHM >= c.closes_at.slice(0, 5);

          return (
            <Card key={c.id}>
              <CardHeader>
                <CardTitle>{c.name}</CardTitle>
                <p className="text-sm text-muted-foreground">{c.address}</p>
                <p className="text-sm text-muted-foreground">
                  Open {c.opens_at.slice(0, 5)} to {c.closes_at.slice(0, 5)}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {c.queue_paused && (
                  <p className="text-sm text-amber-700">
                    The doctor is on a short break. Your turn may take a little
                    longer.
                  </p>
                )}

                {hasActive ? (
                  <p className="text-sm text-muted-foreground">
                    You already have an active token today.
                  </p>
                ) : (
                  <>
                    {closed ? (
                      <p className="text-sm text-muted-foreground">
                        The clinic is closed right now. Walk-in tokens open at{" "}
                        {c.opens_at.slice(0, 5)}.
                      </p>
                    ) : (
                      <div>
                        <p className="mb-2 text-sm font-medium">Walk in now</p>
                        <TakeTokenForm clinicId={c.id} />
                      </div>
                    )}
                    <div>
                      <p className="mb-2 text-sm font-medium">
                        Or book a slot today
                      </p>
                      <BookSlotForm
                        clinicId={c.id}
                        slots={slotsByClinic[c.id] ?? []}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}