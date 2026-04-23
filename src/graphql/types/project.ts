import { eq } from "drizzle-orm";
import { builder } from "../builder";
import { datasets, projects } from "../../db/schema";
import { DatasetType } from "./dataset";

type Project = typeof projects.$inferSelect;

export const ProjectType = builder.objectRef<Project>("Project").implement({
  fields: (t) => ({
    id: t.exposeID("id"),
    name: t.exposeString("name"),
    utility: t.exposeString("utility"),
    city: t.exposeString("city"),
    state: t.exposeString("state"),
    latitude: t.exposeFloat("latitude", { nullable: true }),
    longitude: t.exposeFloat("longitude", { nullable: true }),
    createdAt: t.string({
      resolve: (p) => p.createdAt.toISOString(),
    }),
    dataset: t.field({
      type: DatasetType,
      resolve: async (project, _args, ctx) => {
        const [row] = await ctx.db
          .select()
          .from(datasets)
          .where(eq(datasets.id, project.datasetId));
        return row;
      },
    }),
  }),
});
