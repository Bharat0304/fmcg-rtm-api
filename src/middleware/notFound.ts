import type { NextFunction, Request, Response } from "express";
import { notFound } from "../common/errors";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(notFound(`Route ${req.method} ${req.originalUrl} not found`));
}
