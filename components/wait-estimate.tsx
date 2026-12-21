import { createClient } from "@/lib/supabase/server";

export async function WaitEstimate({ tokenId }: { tokenId: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("patient_queue_info", {
    p_token_id: tokenId,
  });

  if (error || !data || data.length === 0) return null;

  const info = data[0];

  if (info.people_ahead === 0) {
    return (
      <p className="text-sm font-medium text-green-700">
        You&apos;re next. Please stay nearby.
      </p>
    );
  }

  // Round to the nearest 5 minutes so the number looks like an estimate.
  const minutes = Math.max(5, Math.round(info.est_minutes / 5) * 5);

  return (
    <div className="text-sm">
      <p>
        People ahead of you: <strong>{info.people_ahead}</strong>
      </p>
      <p>
        Estimated wait: <strong>about {minutes} min</strong>
      </p>
    </div>
  );
}