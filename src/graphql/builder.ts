import SchemaBuilder from "@pothos/core";
import type { db } from "../db/client";

export type Context = {
  db: typeof db;
};

export const builder = new SchemaBuilder<{ Context: Context }>({});
