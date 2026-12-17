import { z } from "zod";

export const createProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80),
    city: z.string().trim().min(1).max(80),
    interests: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80).optional(),
    city: z.string().trim().min(1).max(80).optional(),
    interests: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export type CreateProfileInput = z.infer<typeof createProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
