import { z } from "zod";
import { idSchema } from "@/lib/validators/common";

export const tokenActionSchema = z.object({
  tokenId: idSchema,
  action: z.enum(["check_in", "no_show", "cancel"]),
});