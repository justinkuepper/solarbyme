import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  doublePrecision,
} from "drizzle-orm/pg-core";

export const datasets = pgTable("datasets", {
  id: serial("id").primaryKey(),
  sourceName: text("source_name").notNull(),
  sourceUrl: text("source_url").notNull(),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  utility: text("utility").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  datasetId: integer("dataset_id")
    .references(() => datasets.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
