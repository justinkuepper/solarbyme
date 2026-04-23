import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { sql } from "drizzle-orm";
import { importSheet } from "../../src/importers/nlrdata";
import { db, pool } from "../../src/db/client";
import { projects, datasets } from "../../src/db/schema";

const tmpRoot = mkdtempSync(join(tmpdir(), "solar-test-"));

afterAll(async () => {
  rmSync(tmpRoot, { recursive: true, force: true });
  await pool.end();
});

beforeEach(async () => {
  await db.execute(
    sql`TRUNCATE ${projects}, ${datasets} RESTART IDENTITY CASCADE`,
  );
});

async function writeFixture(
  rows: Array<Record<string, unknown>>,
  sheetName = "Projects",
) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.addRow(["Project Name", "Utility", "City", "State"]);
  for (const r of rows) {
    ws.addRow([r["Project Name"], r["Utility"], r["City"], r["State"]]);
  }
  const path = join(tmpRoot, `${Date.now()}-${Math.random()}.xlsx`);
  await wb.xlsx.writeFile(path);
  return path;
}

describe("importSheet", () => {
  it("inserts valid rows and reports errors for invalid ones", async () => {
    const filePath = await writeFixture([
      {
        "Project Name": "Sunny Farm",
        Utility: "PG&E",
        City: "Fresno",
        State: "CA",
      },
      {
        "Project Name": "Desert Array",
        Utility: "APS",
        City: "Phoenix",
        State: "AZ",
      },
      { "Project Name": "", Utility: "ConEd", City: "Queens", State: "NY" },
    ]);

    const result = await importSheet({
      source: filePath,
      sheetName: "Projects",
    });

    expect(result.inserted).toBe(2);
    expect(result.skipped).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].issues.join(",")).toContain("name");

    const rows = await db.select().from(projects);
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.name).sort()).toEqual([
      "Desert Array",
      "Sunny Farm",
    ]);

    const ds = await db.select().from(datasets);
    expect(ds).toHaveLength(1);
    expect(rows.every((r) => r.datasetId === ds[0].id)).toBe(true);
  });

  it("rolls back the whole transaction if no valid rows exist -- but still returns a report", async () => {
    const filePath = await writeFixture([
      { "Project Name": "", Utility: "", City: "", State: "" },
    ]);

    const result = await importSheet({
      source: filePath,
      sheetName: "Projects",
    });

    expect(result.inserted).toBe(0);
    expect(result.skipped).toBe(1);

    const ds = await db.select().from(datasets);
    expect(ds).toHaveLength(0);
  });

  it("throws when the sheet is missing", async () => {
    const filePath = await writeFixture([], "Projects");
    await expect(
      importSheet({ source: filePath, sheetName: "NotThere" }),
    ).rejects.toThrow(/sheet not found/);
  });
});
