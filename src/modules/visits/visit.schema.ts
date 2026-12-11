import { z } from "zod";

export const checkInBodySchema = z
  .object({
    sales_rep_id: z.string().uuid("sales_rep_id must be a valid UUID"),
    outlet_id: z.string().uuid("outlet_id must be a valid UUID"),
    lat: z.number().min(-90, "lat must be between -90 and 90").max(90, "lat must be between -90 and 90"),
    lng: z.number().min(-180, "lng must be between -180 and 180").max(180, "lng must be between -180 and 180"),
  })
  .strict();

export type CheckInBody = z.infer<typeof checkInBodySchema>;
