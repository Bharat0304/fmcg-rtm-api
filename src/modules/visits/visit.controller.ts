import type { NextFunction, Request, Response } from "express";
import { checkInBodySchema, listVisitsQuerySchema } from "./visit.schema";
import { checkIn, listVisits } from "./visit.service";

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

export async function listVisitsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = listVisitsQuerySchema.parse(req.query);
    res.json(await listVisits(query));
  } catch (error) {
    next(error);
  }
}
