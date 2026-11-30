/**
 * Records the latest videos of the curated channels (public YouTube feeds) for
 * the standalone demo, which has no server to fetch them.
 *   npx tsx --conditions=react-server scripts/videos-snapshot.ts demo/videos-snapshot.json
 */
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { getVideoFeed } from "../src/server/learning/videos";

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("Usage: videos-snapshot.ts <output.json>");
  const feed = await getVideoFeed([]);
  if (!feed.videos.length && existsSync(out)) {
    console.warn(`Sem vídeos agora; mantendo ${out} anterior.`);
    return;
  }
  await writeFile(out, JSON.stringify(feed, null, 1));
  console.log(`${feed.videos.length} vídeos de ${feed.channels.filter((c) => c.ok).length}/${feed.channels.length} canais`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
