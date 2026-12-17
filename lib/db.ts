import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const local = globalThis as typeof globalThis & { betterghPool?: Pool };
const pool =
  local.betterghPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    connectionTimeoutMillis: 5000,
  });
if (process.env.NODE_ENV !== "production") local.betterghPool = pool;
export const db = drizzle(pool, { schema });
