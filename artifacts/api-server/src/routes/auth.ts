import { Router } from "express";

const router = Router();

/**
 * GET /api/auth/token
 *
 * Returns the currently configured API_ACCESS_TOKEN value.
 * The frontend uses this to populate sessionStorage so that
 * all subsequent apiFetch() calls include Authorization Bearer headers.
 *
 * In production, API_ACCESS_TOKEN must be set via environment variable.
 * In development (NODE_ENV !== production), a default development token
 * is returned so the UI works without manual configuration.
 */
router.get("/token", (_req, res) => {
  const token = process.env.API_ACCESS_TOKEN?.trim();
  if (token) {
    res.json({ token, configured: true });
    return;
  }

  if (process.env.NODE_ENV !== "production") {
    // Development fallback: allow the UI to function without a token
    // The backend will accept any request (mutation auth is enforced only in production)
    res.json({ token: "dev-token", configured: false, development: true });
    return;
  }

  // Production without API_ACCESS_TOKEN configured
  res.status(503).json({
    error: "API_ACCESS_TOKEN not configured",
    configured: false,
  });
});

export default router;
