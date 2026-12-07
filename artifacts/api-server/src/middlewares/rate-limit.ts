import type { RequestHandler } from "express";

interface Window {
  count: number;
  resetAt: number;
}

const windows = new Map<string, Window>();
let cleanupStarted = false;

function ensureCleanup(): void {
  if (cleanupStarted) return;
  cleanupStarted = true;
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, window] of windows) {
      if (window.resetAt <= now) windows.delete(key);
    }
  }, 60_000);
  timer.unref();
}

/**
 * Small in-process fixed-window limiter. Stops a single client from turning a
 * public scraping endpoint into an open proxy. For multi-instance production,
 * replace the Map with a shared store (Redis); the interface stays the same.
 */
export function rateLimit(maxRequests: number, windowMs: number): RequestHandler {
  ensureCleanup();
  return (req, res, next) => {
    const key = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const now = Date.now();
    let window = windows.get(key);
    if (!window || window.resetAt <= now) {
      window = { count: 0, resetAt: now + windowMs };
      windows.set(key, window);
    }
    window.count += 1;
    if (window.count > maxRequests) {
      res.setHeader("Retry-After", Math.ceil((window.resetAt - now) / 1000));
      res.status(429).json({ error: "Too many requests" });
      return;
    }
    next();
  };
}
