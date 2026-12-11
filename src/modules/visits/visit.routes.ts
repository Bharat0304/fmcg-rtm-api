import { Router } from "express";
import { checkInHandler, listVisitsHandler } from "./visit.controller";

export const visitRouter = Router();

visitRouter.get("/visits", listVisitsHandler);
visitRouter.post("/visits/check-in", checkInHandler);
