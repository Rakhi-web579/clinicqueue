import { z } from "zod";

export const walkInSchema = z.object({
  name: z.string().trim().min(2, "Enter the patient's full name"),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"),
});