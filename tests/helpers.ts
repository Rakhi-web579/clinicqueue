import { createClient } from "@supabase/supabase-js";

export const CLINIC_ID = "11111111-1111-1111-1111-111111111111";
export const NO_SUCH_ID = "00000000-0000-0000-0000-000000000000";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export function anonClient() {
  return createClient(url, anonKey, { auth: { persistSession: false } });
}

export async function loginAs(role: "PATIENT" | "RECEPTION" | "DOCTOR") {
  const email = process.env[`TEST_${role}_EMAIL`];
  const password = process.env[`TEST_${role}_PASSWORD`];
  if (!email || !password) {
    throw new Error(`Missing TEST_${role}_EMAIL / TEST_${role}_PASSWORD in .env.test.local`);
  }
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Login failed for ${role}: ${error.message}`);
  return client;
}