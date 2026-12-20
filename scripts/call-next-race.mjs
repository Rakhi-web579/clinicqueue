import { createClient } from "@supabase/supabase-js";

const [clinicId] = process.argv.slice(2);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const { error: authError } = await supabase.auth.signInWithPassword({
  email: "doctor@example.com",
  password: "Test@1234", // the password you set for this user
});
if (authError) throw authError;

// Three "Call next" requests at the exact same moment
const results = await Promise.all(
  [1, 2, 3].map(() =>
    supabase.rpc("doctor_call_next", { _clinic_id: clinicId })
  )
);

results.forEach((r, i) =>
  console.log(
    `request ${i}:`,
    r.error ? `REJECTED (${r.error.message})` : `called token ${r.data.token_no}`
  )
);

const ok = results.filter((r) => !r.error).length;
console.log("Exactly one succeeded:", ok === 1);