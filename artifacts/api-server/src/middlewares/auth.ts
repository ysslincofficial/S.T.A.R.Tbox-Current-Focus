import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const safeEqual = (a: string, b: string): boolean => {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
};

const readToken = (req: Request): { bearer: string | null; apiKey: string | null } => {
  const header = req.get("authorization");
  let bearer: string | null = null;
  let apiKey: string | null = null;

  if (header?.startsWith("Bearer ")) {
    bearer = header.slice(7).trim();
  }

  const apiKeyHeader = req.get("x-api-key");
  if (apiKeyHeader) {
    apiKey = apiKeyHeader.trim();
  }

  return { bearer, apiKey };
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
      res.status(503).json({ error: "Mutations disabled: API_ACCESS_TOKEN not configured" });
      return;
    }

    const { bearer, apiKey } = readToken(req);

    // Validate: require exact match on one of the supported auth methods.
    // Use timingSafeEqual for constant-time comparison (resists timing attacks).
    // Only call safeEqual when both tokens are known to be non-null (guarded by the
    // != null checks below). If either is null, tokenMatch stays false → 401.
    const bearerMatch = bearer !== null && safeEqual(bearer!, requiredToken!);
    const apiKeyMatch = apiKey !== null && safeEqual(apiKey!, requiredToken!);
    const tokenMatch = bearerMatch || apiKeyMatch;

    if (!tokenMatch) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    next();
  };
}
