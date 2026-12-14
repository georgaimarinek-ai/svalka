import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { svalkaDb?: Database };

/** Подключение создаётся при первом запросе, чтобы сборка не требовала базы. */
export function getDb(): Database {
  if (!globalForDb.svalkaDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("Не задана переменная окружения DATABASE_URL");
    }
    const pool = new Pool({ connectionString, max: 5 });
    globalForDb.svalkaDb = drizzle(pool, { schema });
  }
  return globalForDb.svalkaDb;
}
