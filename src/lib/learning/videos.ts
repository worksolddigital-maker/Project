import { decodeEntities } from "@/lib/market/text";

/**
 * YouTube channels that teach trading or broadcast the market live. Every id
 * was checked against the channel's public feed. Channels that promote
 * unauthorized brokers are deliberately not listed.
 */
export type ChannelCategory = "mercado" | "trade" | "ferramentas" | "meus";

export const CHANNEL_CATEGORY_LABELS: Record<ChannelCategory, string> = {
  mercado: "Mercado ao vivo",
  trade: "Day trade e análise técnica",
  ferramentas: "Ferramentas gráficas",
  meus: "Meus canais",
};

export interface Channel {
  id: string;
  name: string;
  category: ChannelCategory;
  about: string;
}

export const CURATED_CHANNELS: Channel[] = [
  { id: "UCxm0tptjIc76-i26EKQ9NpA", name: "InfoMoney", category: "mercado", about: "Notícias e transmissões ao vivo sobre a bolsa, o dólar e a economia." },
  { id: "UCf15n72n6pV0RK6-GOi1s1Q", name: "XP", category: "mercado", about: "Morning Call e análises da equipe de research da XP." },
  { id: "UCE5Uu3nZlVbTur6xwhdoKhg", name: "BTG Pactual", category: "mercado", about: "Morning Call diário e análises de mercado do BTG." },
  { id: "UCYSOMA4Yx1CJvrdI8epLfnA", name: "Genial Investimentos", category: "mercado", about: "Abertura e fechamento do mercado e conteúdo educativo." },
  { id: "UC54YkBkDB9fXO7wDBbRb-8A", name: "BTG Trader", category: "trade", about: "Análise técnica e day trade ao vivo." },
  { id: "UCntXeFBe7WME5MEw4LE-tCg", name: "Stormer", category: "trade", about: "Alexandre Wolwacz: análise técnica, gestão de risco e operações comentadas." },
  { id: "UCz2zerpoRHtO3r2uKFAtcPg", name: "Nelogica", category: "trade", about: "Plataforma Profit: lives e aulas de leitura de gráfico e fluxo." },
  { id: "UCfOflihrkOKDQZ_ZKtF2VfQ", name: "TradingView", category: "ferramentas", about: "Tutoriais de gráficos e indicadores (em inglês)." },
];

export interface Video {
  id: string;
  title: string;
  channelId: string;
  channelName: string;
  publishedAt: string;
  thumbnail: string;
  /** "live" / "upcoming" only when the YouTube API confirmed it; "unknown" otherwise. */
  live: "live" | "upcoming" | "none" | "unknown";
  /** Scheduled or actual start of a live (API only). */
  liveAt: string | null;
  short: boolean;
}

export interface VideoFeed {
  channels: (Channel & { ok: boolean })[];
  videos: Video[];
  /** True when YOUTUBE_API_KEY is configured and live status is real. */
  liveStatus: boolean;
  fetchedAt: string;
}

const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decodeEntities(m[1].trim()) : "";
};

/** Reads the public Atom feed of a channel (https://www.youtube.com/feeds/videos.xml?channel_id=…). */
export function parseChannelFeed(xml: string, fallbackName: string): Video[] {
  const author = tag(xml.match(/<author>[\s\S]*?<\/author>/)?.[0] ?? "", "name") || fallbackName;
  const channelId = tag(xml, "yt:channelId");
  return (xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? []).flatMap((e) => {
    const id = tag(e, "yt:videoId");
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return [];
    const href = e.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? "";
    return [
      {
        id,
        title: tag(e, "title"),
        channelId: tag(e, "yt:channelId") || channelId,
        channelName: author,
        publishedAt: new Date(tag(e, "published")).toISOString(),
        thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
        live: "unknown" as const,
        liveAt: null,
        short: href.includes("/shorts/"),
      },
    ];
  });
}

/** Accepts a channel id or a link like youtube.com/channel/UC…; handles (@nome) need the API. */
export function channelIdFromInput(text: string): string | null {
  const t = text.trim();
  const m = t.match(/(UC[A-Za-z0-9_-]{22})/);
  return m ? m[1] : null;
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
export const channelUrl = (id: string) => `https://www.youtube.com/channel/${id}`;
export const channelLivesUrl = (id: string) => `https://www.youtube.com/channel/${id}/streams`;
