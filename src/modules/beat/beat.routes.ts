import { Router } from "express";
import { getBeatPlanHandler } from "./beat.controller";

export const beatRouter = Router();

beatRouter.get("/reps/:repId/beat-plan", getBeatPlanHandler);
