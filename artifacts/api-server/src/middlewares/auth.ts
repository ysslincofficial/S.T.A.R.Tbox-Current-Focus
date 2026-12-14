import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const safeEqual = (a: string, b: string): boolean => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

const readToken = (req: Request): string | null => {
  const header = req.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7).trim();
  return req.get("x-api-key")?.trim() ?? null;
};

export function requireMutationAuth(requiredToken: string | null, enforce = true) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      next();
      return;
    }
    if (!requiredToken) {
      if (!enforce) {
        next();
        return;
      }
      res.status(503).json({ error: "Mutations are disabled: API_ACCESS_TOKEN is not configured" });
      return;
    }
    const token = readToken(req);
    if (!token || !safeEqual(token, requiredToken)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    next();
  };
}
