import { Router } from "express";
import {
  listOutletsHandler,
  listProductsHandler,
  listRepsHandler,
} from "./catalog.controller";

export const catalogRouter = Router();

catalogRouter.get("/reps", listRepsHandler);
catalogRouter.get("/products", listProductsHandler);
catalogRouter.get("/outlets", listOutletsHandler);
