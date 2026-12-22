import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { rateLimit } from "./middlewares/rate-limit.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { requireMutationAuth } from "./middlewares/auth.js";
import authRouter from "./routes/auth";

const app: Express = express();
const isProduction = process.env.NODE_ENV === "production";

// Required so the per-IP scraper limiter sees the real client behind a proxy.
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy) {
  const trustProxyValue =
    trustProxy === "true"
      ? true
      : trustProxy === "false"
        ? false
        : /^\d+$/.test(trustProxy)
          ? Number(trustProxy)
          : trustProxy;
  app.set("trust proxy", trustProxyValue);
}
const corsOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// Same-origin UI needs no CORS at all in production; only opt-in origins are
// granted cross-origin access. Development reflects the caller for local work.
app.use(
  cors({
    origin: corsOrigins.length > 0 ? corsOrigins : isProduction ? false : ["http://localhost:5000", "http://127.0.0.1:5000"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  }),
);
app.use("/api/session", express.json({ limit: "8mb" }));
app.use("/api/inventory", express.json({ limit: "8mb" }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

const scrapeRateLimit = (() => {
  const raw = process.env.SCRAPE_RATE_LIMIT_PER_MIN;
  const n = raw ? Number(raw) : 30;
  return Number.isInteger(n) && n > 0 && n <= 1000 ? n : 30;
})();
app.use("/api/scrape", rateLimit(scrapeRateLimit, 60_000));
app.use("/api/synthesize", rateLimit(20, 60_000));

app.use("/api", rateLimit(120, 60_000));
app.use(
  "/api",
  requireMutationAuth(process.env.API_ACCESS_TOKEN?.trim() || null, isProduction),
);
app.use("/api", router);
app.use("/api/auth", authRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Error handler must come after routes
app.use(errorHandler);

export default app;
