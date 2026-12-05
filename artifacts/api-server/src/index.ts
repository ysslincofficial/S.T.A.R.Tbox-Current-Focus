import app from "./app";
import { logger } from "./lib/logger";
import { seedDefaultProfile } from "./lib/seed";

const rawPort = process.env["PORT"] ?? "8080";
const port = Number(rawPort);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

if (!process.env["MISTRAL_API_KEY"]) {
  logger.warn(
    "MISTRAL_API_KEY is not set — AI synthesis/intelligence endpoints will fail with 401. " +
      "Copy .env.example to .env at the repo root and add a key from https://console.mistral.ai",
  );
}

seedDefaultProfile()
  .then(() => {
    logger.info("Default profile ready");
    app.listen(port, (err) => {
      if (err) {
        logger.error({ err }, "Error listening on port");
        process.exit(1);
      }
      logger.info({ port }, "Server listening");
    });
  })
  .catch((err) => {
    logger.error({ err }, "Failed to seed default profile");
    process.exit(1);
  });
