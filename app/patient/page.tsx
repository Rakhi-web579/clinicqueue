import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { TakeTokenForm } from "@/components/take-token-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PatientHome() {
  await connection();
  const supabase = await createClient();

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const [{ data: patient }, { data: clinics }, { data: tokens }] =
    await Promise.all([
      supabase.from("patients").select("name").limit(1).maybeSingle(),
      supabase.from("clinics").select("id, name, address"),
      supabase
        .from("tokens")
        .select("id, token_no, status, clinics(name)")
        .eq("token_date", today)
        .order("created_at", { ascending: false }),
    ]);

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
  {t.clinics?.[0]?.name ?? "Unknown Clinic"}
                </div>
                <Badge>{t.status.replace("_", " ")}</Badge>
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
        {clinics?.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle>{c.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{c.address}</p>
            </CardHeader>
            <CardContent>
              <TakeTokenForm clinicId={c.id} />
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}