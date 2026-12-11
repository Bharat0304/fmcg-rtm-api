import type { NextFunction, Request, Response } from "express";
import { checkInBodySchema } from "./visit.schema";
import { checkIn } from "./visit.service";

export async function checkInHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = checkInBodySchema.parse(req.body);
    const result = await checkIn(body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}
