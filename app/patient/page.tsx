import { createClient } from "@/lib/supabase/server";
import { TakeTokenForm } from "@/components/take-token-form";
import { BookSlotForm } from "@/components/book-slot-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ACTIVE = ["waiting", "called", "in_consult"];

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

  const [{ data: patient }, { data: clinics }, { data: tokens }] =
    await Promise.all([
      supabase.from("patients").select("name").limit(1).maybeSingle(),
      supabase.from("clinics").select("id, name, address, opens_at, closes_at"),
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
      <h2 className="text-xl font-semibold">
        Welcome, {patient?.name ?? "patient"}
      </h2>

      <section className="space-y-3">
        <h3 className="font-medium">Your tokens today</h3>
        {tokens?.length ? (
          tokens.map((t) => (
            <Card key={t.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-3xl font-bold">#{t.token_no}</p>
                  <p className="text-sm text-muted-foreground">
                   {t.clinics?.[0]?.name}
                    {t.type === "booked" && t.slot_time
                      ? ` · booked for ${formatTime(t.slot_time)}`
                      : " · walk-in"}
                  </p>
                </div>
                <Badge>{t.status.replace("_", " ")}</Badge>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">You have no token today.</p>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-medium">Clinics</h3>
        {clinics?.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle>{c.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{c.address}</p>
              <p className="text-sm text-muted-foreground">
                Open {c.opens_at.slice(0, 5)} to {c.closes_at.slice(0, 5)}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {hasActive ? (
                <p className="text-sm text-muted-foreground">
                  You already have an active token today.
                </p>
              ) : (
                <>
                  <div>
                    <p className="mb-2 text-sm font-medium">Walk in now</p>
                    <TakeTokenForm clinicId={c.id} />
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium">Or book a slot today</p>
                    <BookSlotForm
                      clinicId={c.id}
                      slots={slotsByClinic[c.id] ?? []}
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}