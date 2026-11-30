import { evaluateSheet, isError, type Sheet } from "./formula";

/** Free text that starts like a formula is escaped so Excel never runs it. */
const safeText = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
const csvCell = (v: string) => (/[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const fileName = (name: string) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 60) || "planilha";

/** CSV for Excel pt-BR (";" separator, UTF-8 BOM) with the computed values of the formulas. */
export function buildSheetCsv(sheet: Pick<Sheet, "name" | "data">): { filename: string; data: string } {
  const values = evaluateSheet(sheet.data.rows);
  const lines = [sheet.data.columns.map((c) => csvCell(safeText(c))).join(";")];
  for (const row of values) {
    lines.push(row.map((v) => (typeof v === "number" ? String(v).replace(".", ",") : csvCell(safeText(v)))).join(";"));
  }
  return { filename: `${fileName(sheet.name)}.csv`, data: `﻿${lines.join("\r\n")}\r\n` };
}

/** Excel workbook with the computed values (numbers stay numbers). */
export async function buildSheetXlsx(sheet: Pick<Sheet, "name" | "data">): Promise<{ filename: string; data: Uint8Array }> {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  wb.creator = "Trading Desk";
  const ws = wb.addWorksheet(sheet.name.slice(0, 31).replace(/[\\/?*[\]:]/g, " ") || "Planilha");
  const header = ws.addRow(sheet.data.columns.map(safeText));
  header.font = { bold: true };
  for (const row of evaluateSheet(sheet.data.rows)) {
    ws.addRow(row.map((v) => (typeof v === "number" ? v : isError(v) ? v : safeText(v))));
  }
  ws.columns.forEach((col, i) => {
    const longest = Math.max(sheet.data.columns[i]?.length ?? 8, ...sheet.data.rows.map((r) => (r[i] ?? "").length));
    col.width = Math.min(60, Math.max(10, longest + 2));
  });
  ws.views = [{ state: "frozen", ySplit: 1 }];
  const buf = await wb.xlsx.writeBuffer();
  return { filename: `${fileName(sheet.name)}.xlsx`, data: new Uint8Array(buf as ArrayBuffer) };
}
