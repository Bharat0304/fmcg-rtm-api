import { Router } from "express";
import { createOrderHandler } from "./order.controller";

export const orderRouter = Router();

orderRouter.post("/orders", createOrderHandler);
