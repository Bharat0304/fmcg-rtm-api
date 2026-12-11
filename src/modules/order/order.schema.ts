import { z } from "zod";

const orderItemSchema = z
  .object({
    sku_code: z.string().trim().min(1, "sku_code is required").max(100),
    qty: z.number().int("qty must be an integer").positive("qty must be a positive integer"),
  })
  .strict();

export const createOrderBodySchema = z
  .object({
    sales_rep_id: z.string().uuid("sales_rep_id must be a valid UUID"),
    outlet_id: z.string().uuid("outlet_id must be a valid UUID"),
    idempotency_key: z.string().trim().min(1).max(100).optional(),
    items: z.array(orderItemSchema).min(1, "items must contain at least one product"),
  })
  .strict();

export type CreateOrderBody = z.infer<typeof createOrderBodySchema>;

export const listOrdersQuerySchema = z.object({
  sales_rep_id: z.string().uuid("sales_rep_id must be a valid UUID").optional(),
  outlet_id: z.string().uuid("outlet_id must be a valid UUID").optional(),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
