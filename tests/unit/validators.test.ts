import { describe, expect, it } from "vitest";
import { idSchema } from "@/lib/validators/common";
import { doctorActionSchema } from "@/lib/validators/doctor";

const CLINIC_ID = "11111111-1111-1111-1111-111111111111";

describe("idSchema", () => {
  it("accepts the seeded clinic id", () => {
    expect(idSchema.safeParse(CLINIC_ID).success).toBe(true);
  });

  it.each(["", "abc", "<clinic id>", "11111111-1111-1111-1111"])(
    "rejects %j",
    (value) => {
      expect(idSchema.safeParse(value).success).toBe(false);
    }
  );
});

describe("doctorActionSchema", () => {
  it("accepts a start action without notes", () => {
    const r = doctorActionSchema.safeParse({ tokenId: CLINIC_ID, action: "start" });
    expect(r.success).toBe(true);
  });

  it("rejects an unknown action", () => {
    const r = doctorActionSchema.safeParse({ tokenId: CLINIC_ID, action: "delete" });
    expect(r.success).toBe(false);
  });

  it("rejects notes longer than 2000 characters", () => {
    const r = doctorActionSchema.safeParse({
      tokenId: CLINIC_ID,
      action: "finish",
      notes: "x".repeat(2001),
    });
    expect(r.success).toBe(false);
  });
});