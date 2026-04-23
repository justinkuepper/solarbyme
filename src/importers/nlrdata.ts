import ExcelJS from "exceljs";
import { z } from "zod";
import { db } from "../db/client";
import { datasets, projects } from "../db/schema";
import { logger } from "../logger";

const BATCH_SIZE = 500;

const HEADER_MAP = {
  "Project Name": "name",
  Utility: "utility",
  City: "city",
  State: "state",
} as const;

const projectRowSchema = z.object({
  name: z.string().min(1),
  utility: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
});

type ProjectRow = z.infer<typeof projectRowSchema>;

export async function importSheet({
  source,
  sheetName,
  sourceName,
}: {
  source: string;
  sheetName: string;
  sourceName?: string;
}): Promise<{
  inserted: number;
  skipped: number;
  errors: { row: number; issues: string[] }[];
}> {
  const workbook = new ExcelJS.Workbook();
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source);
    if (!res.ok)
      throw new Error(`fetch failed: ${res.status} ${res.statusText}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await workbook.xlsx.load(
      buf as unknown as Parameters<typeof workbook.xlsx.load>[0],
    );
  } else {
    await workbook.xlsx.readFile(source);
  }

  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) throw new Error(`sheet not found: ${sheetName}`);

  const colToField: Record<number, keyof ProjectRow> = {};
  worksheet.getRow(1).eachCell((cell, colNumber) => {
    const header = String(cell.value ?? "").trim();
    const field = (HEADER_MAP as Record<string, keyof ProjectRow>)[header];
    if (field) colToField[colNumber] = field;
  });

  const validRows: ProjectRow[] = [];
  const errors: { row: number; issues: string[] }[] = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj: Record<string, unknown> = {};
    for (const [colNum, field] of Object.entries(colToField)) {
      const cell = row.getCell(Number(colNum));
      obj[field] = cell.value == null ? "" : String(cell.value).trim();
    }
    const parsed = projectRowSchema.safeParse(obj);
    if (parsed.success) {
      validRows.push(parsed.data);
    } else {
      errors.push({
        row: rowNumber,
        issues: parsed.error.issues.map(
          (i) => `${i.path.join(".")}: ${i.message}`,
        ),
      });
    }
  });

  if (validRows.length === 0) {
    return { inserted: 0, skipped: errors.length, errors };
  }

  let inserted = 0;
  await db.transaction(async (tx) => {
    const [ds] = await tx
      .insert(datasets)
      .values({ sourceName: sourceName ?? source, sourceUrl: source })
      .returning();

    for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
      const batch = validRows
        .slice(i, i + BATCH_SIZE)
        .map((r) => ({ ...r, datasetId: ds.id }));
      await tx.insert(projects).values(batch);
      inserted += batch.length;
    }
  });

  return { inserted, skipped: errors.length, errors };
}

if (require.main === module) {
  const [source, sheetName] = process.argv.slice(2);
  if (!source || !sheetName) {
    logger.error(
      "usage: tsx src/importers/nlrdata.ts <path-or-url> <sheetName>",
    );
    process.exit(1);
  }
  importSheet({ source, sheetName })
    .then((result) => {
      logger.info(result, "import complete");
      process.exit(0);
    })
    .catch((err) => {
      logger.error({ err }, "import failed");
      process.exit(1);
    });
}
