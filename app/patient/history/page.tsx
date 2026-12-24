import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
export const metadata = { title: "Visit history" };
// Supabase may type a joined row as an object or as a one-item array
function one<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function formatDuration(min: number | string | null) {
  if (min === null) return null;
  const n = Math.round(Number(min));
  return n < 1 ? "under 1 min" : `${n} min`;
}

export default async function VisitHistoryPage() {
  const supabase = await createClient();

  const { data: visits } = await supabase
    .from("visits")
    .select("id, started_at, duration_min, notes, clinics(name)")
    .not("ended_at", "is", null)
    .order("started_at", { ascending: false })
    .limit(30);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Your visit history</h2>
        <Link href="/patient" className="text-sm underline">
          Back to queue
        </Link>
      </div>

      {visits?.length ? (
        <div className="space-y-3">
          {visits.map((v) => (
            <Card key={v.id}>
              <CardContent className="space-y-1 p-4">
                <p className="font-medium">{formatDateTime(v.started_at)}</p>
                <p className="text-sm text-muted-foreground">
                  {one(v.clinics)?.name}
                  {formatDuration(v.duration_min)
                    ? ` · ${formatDuration(v.duration_min)}`
                    : ""}
                </p>
                <p className="text-sm">{v.notes ?? "No notes recorded"}</p>
              </CardContent>
            </Card>
          ))}
          <p className="text-xs text-muted-foreground">
            Showing your latest {visits.length} visits.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          No past visits yet. Finished consultations will appear here.
        </p>
      )}
    </div>
  );
}