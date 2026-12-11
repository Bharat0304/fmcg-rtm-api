import type { NextFunction, Request, Response } from "express";
import { createOrderBodySchema } from "./order.schema";
import { placeOrder } from "./order.service";

export async function createOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = createOrderBodySchema.parse(req.body);
    const result = await placeOrder(body);
    res.status(result.replayed ? 200 : 201).json({ order: result.order });
  } catch (error) {
    next(error);
  }
}
