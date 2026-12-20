import { z } from "zod";
import { idSchema } from "@/lib/validators/common";

export const doctorActionSchema = z.object({
  tokenId: idSchema,
  action: z.enum(["start", "finish", "no_show"]),
  notes: z.string().trim().max(2000, "Notes are too long").optional(),
});