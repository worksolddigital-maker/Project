import "server-only";
import { readFile } from "node:fs/promises";
import { CURATED_CHANNELS, parseChannelFeed, type Channel, type Video, type VideoFeed } from "@/lib/learning/videos";
import { cached } from "@/server/market/cache";

const UA = "Mozilla/5.0 (compatible; TradingDesk/1.0; painel pessoal)";
const FEED_TTL = 15 * 60_000;
const LIVE_TTL = 3 * 60_000;

async function fetchFeed(channel: Channel): Promise<Video[]> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`, {
    headers: { "User-Agent": UA },
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`YouTube respondeu HTTP ${res.status}`);
  return parseChannelFeed(await res.text(), channel.name);
}

/**
 * Live status comes only from the official YouTube Data API (videos.list,
 * 1 quota unit per call) and only when YOUTUBE_API_KEY is set.
 */
async function liveStatus(ids: string[]): Promise<Map<string, { live: Video["live"]; liveAt: string | null }>> {
  const key = process.env.YOUTUBE_API_KEY;
  const out = new Map<string, { live: Video["live"]; liveAt: string | null }>();
  if (!key || !ids.length) return out;
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id=${ids.slice(0, 50).join(",")}&key=${encodeURIComponent(key)}`;
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`YouTube Data API respondeu HTTP ${res.status}`);
  const data = (await res.json()) as {
    items?: { id: string; snippet?: { liveBroadcastContent?: string }; liveStreamingDetails?: { actualStartTime?: string; scheduledStartTime?: string } }[];
  };
  for (const it of data.items ?? []) {
    const c = it.snippet?.liveBroadcastContent;
    out.set(it.id, {
      live: c === "live" ? "live" : c === "upcoming" ? "upcoming" : "none",
      liveAt: it.liveStreamingDetails?.actualStartTime ?? it.liveStreamingDetails?.scheduledStartTime ?? null,
    });
  }
  return out;
}

export async function getVideoFeed(userChannels: { id: string; name: string }[]): Promise<VideoFeed> {
  // Offline/test mode: a recorded feed instead of YouTube.
  if (process.env.VIDEOS_FIXTURE_FILE) return JSON.parse(await readFile(process.env.VIDEOS_FIXTURE_FILE, "utf8")) as VideoFeed;
  const channels: Channel[] = [
    ...CURATED_CHANNELS,
    ...userChannels.filter((u) => !CURATED_CHANNELS.some((c) => c.id === u.id)).map((u) => ({ id: u.id, name: u.name, category: "meus" as const, about: "Canal adicionado por você." })),
  ];
  const results = await Promise.all(channels.map(async (c) => ({ c, r: await cached(`yt:${c.id}`, FEED_TTL, () => fetchFeed(c)) })));
  const videos = results
    .flatMap(({ r }) => r.value ?? [])
    .filter((v) => !v.short)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 80);
  const liveStatusOn = !!process.env.YOUTUBE_API_KEY;
  if (liveStatusOn) {
    const recent = videos.slice(0, 50).map((v) => v.id);
    const st = await cached(`yt-live:${recent.join(",")}`, LIVE_TTL, () => liveStatus(recent));
    for (const v of videos) {
      const s = st.value?.get(v.id);
      if (s) Object.assign(v, s);
    }
  }
  return {
    channels: results.map(({ c, r }) => ({ ...c, ok: !r.error })),
    videos,
    liveStatus: liveStatusOn,
    fetchedAt: new Date().toISOString(),
  };
}
