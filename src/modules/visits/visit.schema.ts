import { z } from "zod";
import { isValidDateOnly } from "../../common/businessDate";

export const checkInBodySchema = z
  .object({
    sales_rep_id: z.string().uuid("sales_rep_id must be a valid UUID"),
    outlet_id: z.string().uuid("outlet_id must be a valid UUID"),
    lat: z.number().min(-90, "lat must be between -90 and 90").max(90, "lat must be between -90 and 90"),
    lng: z.number().min(-180, "lng must be between -180 and 180").max(180, "lng must be between -180 and 180"),
  })
  .strict();

export type CheckInBody = z.infer<typeof checkInBodySchema>;

export const listVisitsQuerySchema = z.object({
  sales_rep_id: z.string().uuid("sales_rep_id must be a valid UUID").optional(),
  outlet_id: z.string().uuid("outlet_id must be a valid UUID").optional(),
  business_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "business_date must be in YYYY-MM-DD format")
    .refine(isValidDateOnly, "business_date must be a real calendar date")
    .optional(),
});

export type ListVisitsQuery = z.infer<typeof listVisitsQuerySchema>;
