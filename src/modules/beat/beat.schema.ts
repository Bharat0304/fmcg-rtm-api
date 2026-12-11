import { z } from "zod";
import { isValidDateOnly } from "../../common/businessDate";

const latitudeSchema = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, "latitude must be a number")
  .transform(Number)
  .refine((n) => n >= -90 && n <= 90, "latitude must be between -90 and 90");

const longitudeSchema = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, "longitude must be a number")
  .transform(Number)
  .refine((n) => n >= -180 && n <= 180, "longitude must be between -180 and 180");

export const beatPlanParamsSchema = z.object({
  repId: z.string().uuid("repId must be a valid UUID"),
});

export const beatPlanQuerySchema = z
  .object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be in YYYY-MM-DD format")
      .refine(isValidDateOnly, "date must be a real calendar date"),
    lat: latitudeSchema.optional(),
    lng: longitudeSchema.optional(),
  })
  .refine((q) => (q.lat === undefined) === (q.lng === undefined), {
    message: "lat and lng must be provided together",
  });

export type BeatPlanQuery = z.infer<typeof beatPlanQuerySchema>;
