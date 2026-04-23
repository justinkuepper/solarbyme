import { builder } from "../builder";

type ImportErrorShape = { row: number; issues: string[] };
type ImportResultShape = {
  inserted: number;
  skipped: number;
  errors: ImportErrorShape[];
};

const ImportErrorType = builder
  .objectRef<ImportErrorShape>("ImportError")
  .implement({
    fields: (t) => ({
      row: t.exposeInt("row"),
      issues: t.exposeStringList("issues"),
    }),
  });

export const ImportResultType = builder
  .objectRef<ImportResultShape>("ImportResult")
  .implement({
    fields: (t) => ({
      inserted: t.exposeInt("inserted"),
      skipped: t.exposeInt("skipped"),
      errors: t.field({ type: [ImportErrorType], resolve: (r) => r.errors }),
    }),
  });
