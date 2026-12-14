import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4 text-center">
      <h1 className="text-4xl font-bold">ClinicQueue</h1>
      <p className="max-w-md text-muted-foreground">
        Know your turn before you reach the clinic. Live OPD queue and
        appointments for small clinics.
      </p>
      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
        >
          Log in
        </Link>
        <Link href="/signup" className="rounded-md border px-4 py-2">
          Sign up
        </Link>
      </div>
    </main>
  );
}