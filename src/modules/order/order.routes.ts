import { Router } from "express";
import { createOrderHandler, listOrdersHandler } from "./order.controller";

export const orderRouter = Router();

orderRouter.get("/orders", listOrdersHandler);
orderRouter.post("/orders", createOrderHandler);
