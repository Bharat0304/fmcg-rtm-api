import { Router } from "express";
import {
  listDistributorsHandler,
  listOutletsHandler,
  listProductsHandler,
  listRepsHandler,
} from "./catalog.controller";

export const catalogRouter = Router();

catalogRouter.get("/distributors", listDistributorsHandler);
catalogRouter.get("/reps", listRepsHandler);
catalogRouter.get("/products", listProductsHandler);
catalogRouter.get("/outlets", listOutletsHandler);
