import { Request, Response, NextFunction } from "express";
import { ZodError, ZodSchema } from "zod";

export function zodDetails(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".") || "request";
    (details[path] ??= []).push(issue.message);
  }
  return details;
}

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req);
    if (!result.success) {
      res.status(400).json({
        error: "Invalid request",
        details: zodDetails(result.error),
      });
      return;
    }
    req.body = result.data.body;
    next();
  };
}