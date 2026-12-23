import { beforeAll, describe, expect, it } from "vitest";
import { CLINIC_ID, NO_SUCH_ID, anonClient, loginAs } from "../helpers";

type Client = Awaited<ReturnType<typeof loginAs>>;

describe("anonymous visitors", () => {
  it.each(["tokens", "patients", "visits", "clinic_staff"])(
    "cannot read %s",
    async (table) => {
      const { data, error } = await anonClient().from(table).select("*").limit(1);
      expect(data).toBeNull();
      expect(error?.code).toBe("42501"); // permission denied
    }
  );

  it("cannot call doctor functions", async () => {
    const { error } = await anonClient().rpc("doctor_call_next", {
      _clinic_id: CLINIC_ID,
    });
    expect(error).not.toBeNull();
  });

  it("cannot call patient_queue_info", async () => {
    const { error } = await anonClient().rpc("patient_queue_info", {
      p_token_id: NO_SUCH_ID,
    });
    expect(error).not.toBeNull();
  });

  it("can read the public board, which contains only anonymous numbers", async () => {
    const { data, error } = await anonClient().rpc("public_queue_board", {
      p_clinic_id: CLINIC_ID,
    });
    expect(error).toBeNull();

    const board = data as Record<string, unknown>;
    expect(Object.keys(board).sort()).toEqual([
      "clinic_name",
      "next_up",
      "now_serving",
      "paused",
      "waiting_count",
    ]);
    for (const n of [...(board.now_serving as unknown[]), ...(board.next_up as unknown[])]) {
      expect(typeof n).toBe("number");
    }
  });
});

describe("patient", () => {
  let patient: Client;
  beforeAll(async () => {
    patient = await loginAs("PATIENT");
  });

  it("cannot update tokens directly", async () => {
    const { error } = await patient
      .from("tokens")
      .update({ status: "done" })
      .eq("id", NO_SUCH_ID);
    expect(error?.code).toBe("42501");
  });

  it("cannot update visits directly", async () => {
    const { error } = await patient
      .from("visits")
      .update({ notes: "x" })
      .eq("id", NO_SUCH_ID);
    expect(error?.code).toBe("42501");
  });

  it("cannot call doctor_call_next", async () => {
    const { error } = await patient.rpc("doctor_call_next", { _clinic_id: CLINIC_ID });
    expect(error?.message).toMatch(/only doctors/i);
  });

  it("cannot cancel a token that is not theirs", async () => {
    const { error } = await patient.rpc("patient_cancel_token", {
      _token_id: NO_SUCH_ID,
    });
    expect(error).not.toBeNull();
  });

  it("gets a clear error for an unknown token", async () => {
    const { error } = await patient.rpc("patient_queue_info", {
      p_token_id: NO_SUCH_ID,
    });
    expect(error?.message).toMatch(/token not found/i);
  });
});

describe("receptionist", () => {
  it("cannot call doctor_call_next", async () => {
    const reception = await loginAs("RECEPTION");
    const { error } = await reception.rpc("doctor_call_next", {
      _clinic_id: CLINIC_ID,
    });
    expect(error?.message).toMatch(/only doctors/i);
  });
});

describe("doctor", () => {
  it("cannot change the clinic row directly", async () => {
    const doctor = await loginAs("DOCTOR");
    const { error } = await doctor
      .from("clinics")
      .update({ queue_paused: true })
      .eq("id", CLINIC_ID);
    expect(error?.code).toBe("42501");
  });
});