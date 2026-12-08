import { Request, Response, NextFunction } from "express";
import { ZodError, ZodSchema } from "zod";

const MAX_DETAILS = 3;
const MAX_MESSAGE_LENGTH = 200;

export function zodDetails(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  let count = 0;
  for (const issue of error.issues) {
    if (count >= MAX_DETAILS) {
      details.request ??= [];
      details.request.push("Additional validation errors omitted");
      break;
    }
    const path = issue.path.join(".") || "request";
    (details[path] ??= []).push(issue.message.slice(0, MAX_MESSAGE_LENGTH));
    count++;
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