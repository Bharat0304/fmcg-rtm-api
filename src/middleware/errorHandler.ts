import type { NextFunction, Request, Response } from "express";
import { Prisma } from "../generated/prisma/client";
import { ZodError } from "zod";
import { AppError } from "../common/errors";
import { logger } from "../lib/logger";

function requestIdOf(req: Request): string | undefined {
  return (req as Request & { id?: string }).id ?? (req.headers["x-request-id"] as string | undefined);
}

function sendError(res: Response, statusCode: number, code: string, message: string, req: Request, details?: unknown) {
  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      requestId: requestIdOf(req),
    },
  });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.errorCode, err.message, req);
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, "VALIDATION_ERROR", "Invalid request data", req, err.issues.map((i) => ({
      path: i.path.join("."),
      message: i.message,
    })));
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      sendError(res, 409, "CONFLICT", "A record with this value already exists", req);
      return;
    }
    if (err.code === "P2025") {
      sendError(res, 404, "NOT_FOUND", "Record not found", req);
      return;
    }
    if (err.code === "P2003") {
      sendError(res, 409, "CONFLICT", "Operation violates a relationship constraint", req);
      return;
    }
  }

  logger.error({ err, requestId: requestIdOf(req) }, "Unhandled error");
  sendError(res, 500, "INTERNAL_ERROR", "Internal server error", req);
}
