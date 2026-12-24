import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validators/common";
import { BoardRefresh } from "@/components/board-refresh";
export const metadata = { title: "Now serving" };
type Board = {
  clinic_name: string;
  paused: boolean;
  now_serving: number[];
  next_up: number[];
  waiting_count: number;
};

export default async function BoardPage({
  params,
}: {
  params: Promise<{ clinicId: string }>;
}) {
  const { clinicId } = await params;
  if (!idSchema.safeParse(clinicId).success) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc("public_queue_board", {
    p_clinic_id: clinicId,
  });
  if (!data) notFound();

  const board = data as unknown as Board;

  return (
    <main className="min-h-screen bg-slate-900 p-8 text-white">
      <BoardRefresh />
      <h1 className="text-center text-3xl font-semibold">
        {board.clinic_name}
      </h1>

      {board.paused && (
        <p className="mx-auto mt-4 max-w-xl rounded-md bg-amber-500 p-3 text-center text-lg font-medium text-black">
          The doctor is on a short break. We will resume shortly.
        </p>
      )}

      <section className="mt-10 text-center">
        <p className="text-xl uppercase tracking-widest text-slate-300">
          Now serving
        </p>
        {board.now_serving.length ? (
          <p className="mt-2 text-9xl font-bold">
            {board.now_serving.map((n) => `#${n}`).join("  ")}
          </p>
        ) : (
          <p className="mt-6 text-4xl text-slate-400">No one right now</p>
        )}
      </section>

      <section className="mt-12 text-center">
        <p className="text-xl uppercase tracking-widest text-slate-300">
          Next up
        </p>
        {board.next_up.length ? (
          <p className="mt-3 text-5xl font-semibold">
            {board.next_up.map((n) => `#${n}`).join("   ")}
          </p>
        ) : (
          <p className="mt-3 text-2xl text-slate-400">Nobody waiting</p>
        )}
        <p className="mt-6 text-lg text-slate-400">
          {board.waiting_count} waiting
        </p>
      </section>
    </main>
  );
}