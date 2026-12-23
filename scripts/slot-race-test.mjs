import { createClient } from "@supabase/supabase-js";

const [clinicId, patientA, patientB] = process.argv.slice(2);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const { error: authError } = await supabase.auth.signInWithPassword({
  email: "reception1@example.com",
  password: "Test@1234", // the password you set for this user
});
if (authError) throw authError;

// A slot about 20-35 minutes from now, on the 15-minute grid
const slot = new Date(Math.ceil((Date.now() + 20 * 60000) / 900000) * 900000).toISOString();
console.log("Trying to book:", slot);

const results = await Promise.all(
  [patientA, patientB].map((id) =>
    supabase.rpc("create_token", {
      _clinic_id: clinicId,
      _patient_id: id,
      _type: "booked",
      _slot_time: slot,
    })
  )
);

results.forEach((r, i) =>
  console.log(`request ${i}:`, r.error ? `REJECTED (${r.error.message})` : `token ${r.data.token_no}`)
);

const winners = results.filter((r) => !r.error).length;
console.log("Exactly one winner:", winners === 1);