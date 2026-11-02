import { z } from "zod";

/** Login menerima email atau username. */
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email atau username wajib diisi")
    .max(120),
  password: z
    .string()
    .min(1, "Password wajib diisi")
    .min(6, "Password minimal 6 karakter"),
});

export type LoginFormData = z.infer<typeof loginSchema>;
