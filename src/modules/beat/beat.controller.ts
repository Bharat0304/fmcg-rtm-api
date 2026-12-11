import type { NextFunction, Request, Response } from "express";
import { beatPlanParamsSchema, beatPlanQuerySchema } from "./beat.schema";
import { getBeatPlan } from "./beat.service";

export async function getBeatPlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { repId } = beatPlanParamsSchema.parse(req.params);
    const query = beatPlanQuerySchema.parse(
      Object.fromEntries(
        Object.entries(req.query).filter(([, v]) => v !== ""),
      ),
    );
    const result = await getBeatPlan(repId, query);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
