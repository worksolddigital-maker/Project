import { sheetUpdateSchema } from "@/lib/validation/schemas";
import { getDb } from "@/server/db/client";
import { idParam, json, readJson, requireUser, route, type IdContext } from "@/server/http";
import { deleteSheet, getSheet, updateSheet } from "@/server/repositories/learning";

export const GET = route<IdContext>(async (_request, ctx) => {
  const user = await requireUser();
  return json({ sheet: await getSheet(await getDb(), user.id, await idParam(ctx)) });
});

export const PATCH = route<IdContext>(async (request, ctx) => {
  const user = await requireUser();
  const input = await readJson(request, sheetUpdateSchema);
  return json({ sheet: await updateSheet(await getDb(), user.id, await idParam(ctx), input) });
});

export const DELETE = route<IdContext>(async (_request, ctx) => {
  const user = await requireUser();
  await deleteSheet(await getDb(), user.id, await idParam(ctx));
  return json({ ok: true });
});
