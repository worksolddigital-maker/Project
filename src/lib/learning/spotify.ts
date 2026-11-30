/** Spotify focus playlists (official Spotify playlists, checked through Spotify's oEmbed). */
export const SPOTIFY_PRESETS: { uri: string; name: string; mood: string }[] = [
  { uri: "playlist/37i9dQZF1DWZeKCadgRdKQ", name: "Deep Focus", mood: "Concentração" },
  { uri: "playlist/37i9dQZF1DWWQRwui0ExPn", name: "lofi beats", mood: "Lo-fi" },
  { uri: "playlist/37i9dQZF1DX4sWSpwq3LiO", name: "Peaceful Piano", mood: "Piano calmo" },
  { uri: "playlist/37i9dQZF1DWXLeA8Omikj7", name: "Brain Food", mood: "Eletrônica leve" },
  { uri: "playlist/37i9dQZF1DX9sIqqvKsjG8", name: "Instrumental Study", mood: "Instrumental" },
  { uri: "playlist/37i9dQZF1DX8NTLI2TtZa6", name: "Intense Studying", mood: "Estudo intenso" },
  { uri: "playlist/37i9dQZF1DWZqd5JICZI0u", name: "Peaceful Meditation", mood: "Calma" },
];

const KINDS = ["playlist", "album", "track", "episode", "show", "artist"] as const;

/**
 * Turns what the person pastes (open.spotify.com link, with or without
 * /intl-pt/, or a spotify: URI) into "kind/id". Null when it is not Spotify.
 */
export function parseSpotifyLink(input: string): string | null {
  const t = input.trim();
  const uri = t.match(/^spotify:(playlist|album|track|episode|show|artist):([A-Za-z0-9]{22})$/);
  if (uri) return `${uri[1]}/${uri[2]}`;
  try {
    const url = new URL(t);
    if (url.hostname !== "open.spotify.com") return null;
    const parts = url.pathname.split("/").filter(Boolean).filter((p) => !p.startsWith("intl-"));
    const [kind, id] = parts[0] === "embed" ? parts.slice(1) : parts;
    return (KINDS as readonly string[]).includes(kind) && /^[A-Za-z0-9]{22}$/.test(id ?? "") ? `${kind}/${id}` : null;
  } catch {
    return null;
  }
}

export const spotifyEmbedUrl = (uri: string) => `https://open.spotify.com/embed/${uri}?utm_source=generator&theme=0`;
export const spotifyOpenUrl = (uri: string) => `https://open.spotify.com/${uri}`;
