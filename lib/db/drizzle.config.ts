import { defineConfig } from "drizzle-kit";
import path from "path";

try {
  process.loadEnvFile(path.resolve(__dirname, "../../.env"));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

const dbPath = process.env.SQLITE_DB_PATH ?? path.resolve(process.cwd(), "../../data/startbox.db");

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "turso",
  dbCredentials: {
    url: `file:${dbPath}`,
  },
});
