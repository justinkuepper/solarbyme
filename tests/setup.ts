import { config } from "dotenv";
import { resolve } from "node:path";
import { existsSync } from "node:fs";

const envTest = resolve(__dirname, "../.env.test");
if (existsSync(envTest)) {
  config({ path: envTest, override: true });
}

process.env.NODE_ENV = "test";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Create a .env.test with a DATABASE_URL pointing at a disposable test database (e.g. postgres://localhost/solar_test).",
  );
}

// Run migrations against the test DB. Dynamic imports so env vars are set
// before the drizzle client initializes.
const { Pool } = await import("pg");
const { drizzle } = await import("drizzle-orm/node-postgres");
const { migrate } = await import("drizzle-orm/node-postgres/migrator");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const migrationDb = drizzle(pool);
await migrate(migrationDb, { migrationsFolder: "./src/db/migrations" });
await pool.end();
