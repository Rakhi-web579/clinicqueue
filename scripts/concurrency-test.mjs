import { createClient } from "@supabase/supabase-js";

const [clinicId, ...patientIds] = process.argv.slice(2);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const { error: authError } = await supabase.auth.signInWithPassword({
  email: "reception1@example.com",
  password: "Test@1234", // use the password you set for this test user
});
if (authError) throw authError;

// Fire every request at the same moment
const results = await Promise.all(
  patientIds.map((id) =>
    supabase.rpc("create_token", { _clinic_id: clinicId, _patient_id: id })
  )
);

const numbers = [];
results.forEach((r, i) => {
  if (r.error) console.log(`request ${i}: ERROR ${r.error.message}`);
  else {
    console.log(`request ${i}: token ${r.data.token_no}`);
    numbers.push(r.data.token_no);
  }
});

console.log("All numbers unique:", new Set(numbers).size === numbers.length);