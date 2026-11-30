import { buildSheetCsv, buildSheetXlsx } from "@/lib/sheets/export";
import { getDb } from "@/server/db/client";
import { idParam, requireUser, route, type IdContext } from "@/server/http";
import { getSheet } from "@/server/repositories/learning";

/** `?format=csv` or `?format=xlsx` (default). */
export const GET = route<IdContext>(async (request, ctx) => {
  const user = await requireUser();
  const sheet = await getSheet(await getDb(), user.id, await idParam(ctx));
  const csv = request.nextUrl.searchParams.get("format") === "csv";
  const file = csv ? buildSheetCsv(sheet) : await buildSheetXlsx(sheet);
  return new Response(file.data as BodyInit, {
    headers: {
      "Content-Type": csv ? "text/csv; charset=utf-8" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file.filename}"`,
      "Cache-Control": "no-store",
    },
  });
});
