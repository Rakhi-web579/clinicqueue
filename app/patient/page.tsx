import { createClient } from "@/lib/supabase/server";

export default async function PatientHome() {
  const supabase = await createClient();

  const { data: patients } = await supabase.from("patients").select("name");
  const { data: clinics } = await supabase
    .from("clinics")
    .select("name, address");

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">
        Welcome, {patients?.[0]?.name ?? "patient"}
      </h2>
      <p className="text-sm text-muted-foreground">
        Patient records visible to you: {patients?.length ?? 0} (should be 1)
      </p>
      <div>
        <h3 className="font-medium">Clinics</h3>
        <ul className="list-disc pl-5">
          {clinics?.map((c) => (
            <li key={c.name}>
              {c.name}, {c.address}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}