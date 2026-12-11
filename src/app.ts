import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFound";
import { requestLogger } from "./middleware/requestLogger";
import { beatRouter } from "./modules/beat/beat.routes";
import { catalogRouter } from "./modules/catalog/catalog.routes";
import { healthRouter } from "./modules/health/health.routes";
import { orderRouter } from "./modules/order/order.routes";
import { visitRouter } from "./modules/visits/visit.routes";

export const app = express();

app.use(requestLogger);
app.use(helmet());
const corsOrigins = env.CORS_ORIGIN?.split(",").map((o) => o.trim()).filter(Boolean);

app.use(
  cors({
    origin: corsOrigins ?? (env.NODE_ENV === "production" ? false : true),
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

app.use(healthRouter);
app.use("/api/v1", beatRouter);
app.use("/api/v1", catalogRouter);
app.use("/api/v1", visitRouter);
app.use("/api/v1", orderRouter);

app.use(notFoundHandler);
app.use(errorHandler);
