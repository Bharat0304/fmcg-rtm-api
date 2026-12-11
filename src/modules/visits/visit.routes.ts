import { Router } from "express";
import { checkInHandler } from "./visit.controller";

export const visitRouter = Router();

visitRouter.post("/visits/check-in", checkInHandler);
