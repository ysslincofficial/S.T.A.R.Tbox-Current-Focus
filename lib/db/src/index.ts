import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import { mkdirSync } from "fs";
import path from "path";
import * as schema from "./schema";

const workspaceRoot = path.resolve(__dirname, "../../..");
const configuredPath = process.env.SQLITE_DB_PATH;
const dbPath = configuredPath
  ? path.resolve(workspaceRoot, configuredPath)
  : path.resolve(workspaceRoot, "data/startbox.db");

mkdirSync(path.dirname(dbPath), { recursive: true });

const client = createClient({ url: `file:${dbPath}` });

export const db = drizzle(client, { schema });
export * from "./schema";
