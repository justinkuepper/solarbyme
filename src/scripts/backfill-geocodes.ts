import { and, isNull, sql } from "drizzle-orm";
import { db, pool } from "../db/client";
import { projects } from "../db/schema";
import { geocodeCity } from "../geocoder/nominatim";
import { logger } from "../logger";

const RATE_LIMIT_MS = 1100;

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const rows = await db
    .selectDistinct({ city: projects.city, state: projects.state })
    .from(projects)
    .where(and(isNull(projects.latitude), isNull(projects.longitude)));

  logger.info({ pairs: rows.length }, "backfill: distinct city/state pairs");

  let updated = 0;
  let missed = 0;

  for (const { city, state } of rows) {
    const coords = await geocodeCity(city, state);
    await sleep(RATE_LIMIT_MS);

    if (!coords) {
      logger.warn({ city, state }, "backfill: no match");
      missed += 1;
      continue;
    }

    const result = await db
      .update(projects)
      .set({ latitude: coords.lat, longitude: coords.lng })
      .where(
        and(
          sql`${projects.city} = ${city}`,
          sql`${projects.state} = ${state}`,
          isNull(projects.latitude),
        ),
      );

    updated += result.rowCount ?? 0;
    logger.info({ city, state, ...coords }, "backfill: matched");
  }

  logger.info({ updated, missed }, "backfill: complete");
  await pool.end();
}

main().catch((err) => {
  logger.error({ err }, "backfill: failed");
  process.exit(1);
});
