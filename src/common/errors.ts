export class AppError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;
  readonly isOperational: boolean;

  constructor(statusCode: number, errorCode: string, message: string, isOperational = true) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = isOperational;
  }
}

export const badRequest = (message: string, errorCode = "BAD_REQUEST") =>
  new AppError(400, errorCode, message);

export const forbidden = (message = "Forbidden", errorCode = "FORBIDDEN") =>
  new AppError(403, errorCode, message);

export const notFound = (message = "Resource not found", errorCode = "NOT_FOUND") =>
  new AppError(404, errorCode, message);

export const conflict = (message: string, errorCode = "CONFLICT") =>
  new AppError(409, errorCode, message);
