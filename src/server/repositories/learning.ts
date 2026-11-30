import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import type { CourseProgress } from "@/lib/learning/course";
import type { Sheet, SheetData, SheetSummary } from "@/lib/sheets/formula";
import type { Db } from "@/server/db/client";
import { lessonProgress, sheets } from "@/server/db/schema";
import { ApiError } from "@/server/http";

/* ---------------------------------- Course --------------------------------- */

export async function getCourseProgress(db: Db, userId: string): Promise<CourseProgress> {
  const rows = await db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId));
  return Object.fromEntries(rows.map((r) => [r.lessonId, { completedAt: r.completedAt.toISOString(), score: r.score }]));
}

export async function setLessonProgress(db: Db, userId: string, input: { lessonId: string; completed: boolean; score: number | null }): Promise<CourseProgress> {
  if (input.completed) {
    await db
      .insert(lessonProgress)
      .values({ userId, lessonId: input.lessonId, score: input.score })
      .onConflictDoUpdate({ target: [lessonProgress.userId, lessonProgress.lessonId], set: { score: input.score, completedAt: new Date() } });
  } else {
    await db.delete(lessonProgress).where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, input.lessonId)));
  }
  return getCourseProgress(db, userId);
}

/* ---------------------------------- Sheets --------------------------------- */

const MAX_SHEETS = 50;
const toSheet = (r: typeof sheets.$inferSelect): Sheet => ({ id: r.id, name: r.name, data: r.data, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() });

export async function listSheets(db: Db, userId: string): Promise<SheetSummary[]> {
  const rows = await db.select({ id: sheets.id, name: sheets.name, updatedAt: sheets.updatedAt }).from(sheets).where(eq(sheets.userId, userId)).orderBy(desc(sheets.updatedAt));
  return rows.map((r) => ({ id: r.id, name: r.name, updatedAt: r.updatedAt.toISOString() }));
}

export async function getSheet(db: Db, userId: string, id: string): Promise<Sheet> {
  const [row] = await db.select().from(sheets).where(and(eq(sheets.id, id), eq(sheets.userId, userId))).limit(1);
  if (!row) throw new ApiError(404, "Planilha não encontrada.");
  return toSheet(row);
}

export async function createSheet(db: Db, userId: string, input: { name: string; data: SheetData }): Promise<Sheet> {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(sheets).where(eq(sheets.userId, userId));
  if (count >= MAX_SHEETS) throw new ApiError(422, `Limite de ${MAX_SHEETS} planilhas atingido.`);
  const [row] = await db.insert(sheets).values({ userId, name: input.name, data: input.data }).returning();
  return toSheet(row);
}

export async function updateSheet(db: Db, userId: string, id: string, input: { name?: string; data?: SheetData }): Promise<Sheet> {
  const [row] = await db
    .update(sheets)
    .set({ ...(input.name !== undefined ? { name: input.name } : {}), ...(input.data !== undefined ? { data: input.data } : {}), updatedAt: new Date() })
    .where(and(eq(sheets.id, id), eq(sheets.userId, userId)))
    .returning();
  if (!row) throw new ApiError(404, "Planilha não encontrada.");
  return toSheet(row);
}

export async function deleteSheet(db: Db, userId: string, id: string): Promise<void> {
  const rows = await db.delete(sheets).where(and(eq(sheets.id, id), eq(sheets.userId, userId))).returning({ id: sheets.id });
  if (!rows.length) throw new ApiError(404, "Planilha não encontrada.");
}
