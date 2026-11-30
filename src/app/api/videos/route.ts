import { getVideoFeed } from "@/server/learning/videos";
import { getDb } from "@/server/db/client";
import { json, requireUser, route } from "@/server/http";
import { getSettings } from "@/server/repositories/entities";

/** Latest videos of the curated and user channels (public YouTube feeds). */
export const GET = route(async () => {
  const user = await requireUser();
  const settings = await getSettings(await getDb(), user.id);
  return json({ feed: await getVideoFeed(settings.youtubeChannels) }, { headers: { "Cache-Control": "no-store" } });
});
