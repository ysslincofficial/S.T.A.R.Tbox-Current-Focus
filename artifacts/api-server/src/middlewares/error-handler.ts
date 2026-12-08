import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { logger } from "../lib/logger.js";
import { zodDetails } from "../lib/validate.js";

type HttpError = Error & {
  status?: unknown;
  statusCode?: unknown;
  type?: unknown;
  body?: unknown;
};

function httpStatus(err: HttpError): number {
  const status = err.status ?? err.statusCode;
  return Number.isInteger(status) && Number(status) >= 400 && Number(status) <= 599
    ? Number(status)
    : 500;
}

export function errorHandler(
  err: HttpError,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Invalid request",
      details: zodDetails(err),
    });
    return;
  }

  // Body-parser syntax errors (malformed JSON) are client errors, not server faults.
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  const status = httpStatus(err);
  if (status >= 500) {
    const log = req.log ?? logger;
    log.error({ err }, "Unhandled error");
    res.status(500).json({ error: "Internal server error" });
    return;
  }

  res.status(status).json({
    error: err.message || "Request failed",
  });
}