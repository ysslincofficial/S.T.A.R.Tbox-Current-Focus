import { defineConfig } from "drizzle-kit";
import { mkdirSync } from "fs";
import path from "path";

try {
  process.loadEnvFile(path.resolve(__dirname, "../../.env"));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

const workspaceRoot = path.resolve(__dirname, "../..");
const configuredPath = process.env.SQLITE_DB_PATH;
const dbPath = configuredPath
  ? path.resolve(workspaceRoot, configuredPath)
  : path.resolve(workspaceRoot, "data/startbox.db");

mkdirSync(path.dirname(dbPath), { recursive: true });

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "turso",
  dbCredentials: {
    url: `file:${dbPath}`,
  },
});
