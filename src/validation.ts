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

export const createGatheringSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(1000),
    activityType: z.string().trim().min(1).max(60),
    venueName: z.string().trim().min(1).max(120),
    venueAddress: z.string().trim().min(1).max(200),
    city: z.string().trim().min(1).max(80),
    longitude: z.number().min(-180).max(180).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    startTime: z.string().datetime({ offset: true }),
    capacity: z.number().int().min(1).max(1000),
    imageAssetId: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]{1,63}$/)
      .optional(),
  })
  .strict()
  .refine(
    (value) =>
      (value.longitude === undefined) === (value.latitude === undefined),
    {
      message: "longitude and latitude must be provided together",
      path: ["longitude"],
    },
  );

export const discoveryQuerySchema = z
  .object({
    city: z.string().trim().min(1).max(80).optional(),
    activityType: z.string().trim().min(1).max(60).optional(),
    from: z.string().datetime({ offset: true }).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().min(1).max(2048).optional(),
  })
  .strict();

export type CreateGatheringInput = z.infer<typeof createGatheringSchema>;
export type DiscoveryQueryInput = z.infer<typeof discoveryQuerySchema>;
