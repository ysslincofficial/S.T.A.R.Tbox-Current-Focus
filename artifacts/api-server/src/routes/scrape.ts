import { Router } from "express";
import { logger } from "../lib/logger.js";
import { SsrfError } from "../lib/ssrf-policy.js";
import { parseScrapeInput, runScrape } from "../lib/scrape-service.js";

const router = Router();

function statusFor(code: SsrfError["code"]): number {
  switch (code) {
    case "invalid_url":
    case "blocked_scheme":
    case "blocked_port":
      return 400;
    case "blocked_hostname":
    case "blocked_ip":
    case "credential_host_not_allowed":
      return 403;
    default:
      return 502;
  }
}

router.post("/scrape", async (req, res) => {
  let input;
  try {
    input = parseScrapeInput(req.body);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid request";
    return res.status(400).json({ error: message });
  }

  try {
    return res.json(await runScrape(input));
  } catch (err) {
    if (err instanceof SsrfError) {
      logger.warn({ code: err.code }, "[scrape] request rejected");
      return res.status(statusFor(err.code)).json({ error: err.message });
    }
    logger.error({ err }, "[scrape] unexpected failure");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
