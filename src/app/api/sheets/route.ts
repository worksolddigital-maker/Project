import { sheetCreateSchema } from "@/lib/validation/schemas";
import { getDb } from "@/server/db/client";
import { json, readJson, requireUser, route } from "@/server/http";
import { createSheet, listSheets } from "@/server/repositories/learning";

export const GET = route(async () => {
  const user = await requireUser();
  return json({ sheets: await listSheets(await getDb(), user.id) });
});

export const POST = route(async (request) => {
  const user = await requireUser();
  const input = await readJson(request, sheetCreateSchema);
  return json({ sheet: await createSheet(await getDb(), user.id, input) }, { status: 201 });
});
