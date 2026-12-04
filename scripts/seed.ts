import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { seedDemo, DEMO_PHONE, DEMO_PASSWORD } from "../src/db/seed-demo";

const client = postgres((process.env.DATABASE_URL ?? process.env.POSTGRES_URL)!, { prepare: false, max: 1 });
const db = drizzle({ client, schema });
seedDemo(db)
  .then((r) => console.log("Demo seeded:", r, `login ${DEMO_PHONE} / ${DEMO_PASSWORD}`))
  .finally(() => client.end());
