import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { builder } from "./builder";
import { datasets, projects } from "../db/schema";
import { importSheet } from "../importers/nlrdata";
import { DatasetType } from "./types/dataset";
import { ImportResultType } from "./types/importResult";
import { ProjectType } from "./types/project";

builder.queryType({
  fields: (t) => ({
    datasets: t.field({
      type: [DatasetType],
      resolve: (_parent, _args, ctx) => ctx.db.select().from(datasets),
    }),
    projects: t.field({
      type: [ProjectType],
      resolve: (_parent, _args, ctx) => ctx.db.select().from(projects),
    }),
    project: t.field({
      type: ProjectType,
      nullable: true,
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_parent, { id }, ctx) => {
        const [row] = await ctx.db
          .select()
          .from(projects)
          .where(eq(projects.id, id));
        return row ?? null;
      },
    }),
  }),
});

builder.mutationType({
  fields: (t) => ({
    importRecords: t.field({
      type: ImportResultType,
      args: {
        source: t.arg.string({ required: true }),
        sheetName: t.arg.string({ required: true }),
        sourceName: t.arg.string({ required: false }),
      },
      resolve: (_parent, { source, sheetName, sourceName }) => {
        if (!/^https?:\/\//.test(source)) {
          throw new GraphQLError("source must be an http(s) URL", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return importSheet({
          source,
          sheetName,
          sourceName: sourceName ?? undefined,
        });
      },
    }),
  }),
});

export const schema = builder.toSchema();
