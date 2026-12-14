import app from "./app";
import { getAiStatus } from "./lib/ai-provider";
import { logger } from "./lib/logger";
import { seedDefaultProfile } from "./lib/seed";

const rawPort = process.env["PORT"] ?? "8080";
const port = Number(rawPort);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const aiStatus = getAiStatus();
const configuredProviders = aiStatus.providers.filter((provider) => provider.configured);

if (configuredProviders.length === 0) {
  logger.warn(
    "No AI provider is configured — AI synthesis will fail. " +
      "Copy .env.example to .env at the repo root and add GROQ_API_KEY (or MISTRAL_API_KEY).",
  );
} else {
  logger.info(
    {
      provider: aiStatus.provider,
      fallbackEnabled: aiStatus.fallbackEnabled,
      configured: configuredProviders.map((provider) => provider.provider),
    },
    "AI provider ready",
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
