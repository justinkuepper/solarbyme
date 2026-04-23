import { builder } from "../builder";
import type { datasets } from "../../db/schema";

type Dataset = typeof datasets.$inferSelect;

export const DatasetType = builder.objectRef<Dataset>("Dataset").implement({
  fields: (t) => ({
    id: t.exposeID("id"),
    sourceName: t.exposeString("sourceName"),
    sourceUrl: t.exposeString("sourceUrl"),
    publishedAt: t.string({
      nullable: true,
      resolve: (d) => d.publishedAt?.toISOString() ?? null,
    }),
    createdAt: t.string({
      resolve: (d) => d.createdAt.toISOString(),
    }),
  }),
});
