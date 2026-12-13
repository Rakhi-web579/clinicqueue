import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function ClinicsTest() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("clinics").select("*");
  return <pre>{JSON.stringify({ data, error }, null, 2)}</pre>;
}

export default function Home() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <ClinicsTest />
    </Suspense>
  );
}