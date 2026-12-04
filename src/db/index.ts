import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DB = PostgresJsDatabase<typeof schema>;
const globalForDb = globalThis as unknown as { __db?: DB };

function getDb(): DB {
  if (globalForDb.__db) return globalForDb.__db;
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  const client = postgres(url, {
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    prepare: false, // works with pgBouncer / Neon pooled connections
  });
  globalForDb.__db = drizzle({ client, schema });
  return globalForDb.__db;
}

/** Lazily-connected database (so builds don't need DATABASE_URL). */
export const db = new Proxy({} as DB, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
export { schema };
