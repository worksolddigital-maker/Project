import { lessonProgressSchema } from "@/lib/validation/schemas";
import { getDb } from "@/server/db/client";
import { json, readJson, requireUser, route } from "@/server/http";
import { getCourseProgress, setLessonProgress } from "@/server/repositories/learning";

export const GET = route(async () => {
  const user = await requireUser();
  return json({ progress: await getCourseProgress(await getDb(), user.id) });
});

export const PUT = route(async (request) => {
  const user = await requireUser();
  const input = await readJson(request, lessonProgressSchema);
  return json({ progress: await setLessonProgress(await getDb(), user.id, input) });
});
