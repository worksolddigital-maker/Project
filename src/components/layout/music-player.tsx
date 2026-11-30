"use client";

import { Headphones, Music2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAppData } from "@/hooks/app-data";
import { useUpdateSettings } from "@/lib/api/hooks";
import { cn } from "@/lib/cn";
import {
  parseSpotifyLink,
  SPOTIFY_PRESETS,
  spotifyEmbedUrl,
  spotifyOpenUrl,
} from "@/lib/learning/spotify";

/**
 * Spotify player (official embed) in the top bar. The iframe loads only after
 * the first open and then stays mounted, so the music keeps playing while
 * moving between pages. Logged-in Spotify users hear full tracks; others get
 * the previews Spotify allows.
 */
export function MusicPlayer() {
  const { settings } = useAppData();
  const update = useUpdateSettings();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [uri, setUri] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const current = uri ?? settings?.spotifyUri ?? SPOTIFY_PRESETS[0].uri;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) =>
      ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (next: string) => {
    setUri(next);
    setError(null);
    if (settings && settings.spotifyUri !== next)
      update.mutate({ spotifyUri: next });
  };

  const playPasted = () => {
    const parsed = parseSpotifyLink(link);
    if (!parsed)
      return setError(
        "Cole um link do Spotify (playlist, álbum, música ou podcast).",
      );
    setLink("");
    choose(parsed);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setLoaded(true);
        }}
        className={cn(
          "focus-ring relative grid size-10 place-items-center rounded-lg border border-line bg-white/[0.03] transition-colors hover:text-fg",
          loaded ? "text-pos" : "text-muted",
        )}
        aria-label="Música para foco (Spotify)"
        aria-expanded={open}
        title="Música para foco"
        data-testid="music-toggle"
      >
        <Headphones className="size-[18px]" strokeWidth={1.75} />
        {loaded && (
          <span
            className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-pos"
            aria-hidden
          />
        )}
      </button>

      {/* Kept mounted after the first open: hiding it does not stop the music. */}
      {loaded && (
        <div
          className={cn(
            "glass-strong fixed top-[68px] right-[max(12px,env(safe-area-inset-right,0px))] z-[70] w-[min(380px,calc(100vw-24px))] rounded-2xl p-3 transition-[opacity,transform] duration-200",
            open
              ? "translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-1 opacity-0",
          )}
          role="dialog"
          aria-label="Player de música"
          aria-hidden={!open}
          data-testid="music-panel"
          data-lenis-prevent
        >
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold text-fg">
              <Music2 className="size-4 text-pos" /> Música para foco
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-subtle hover:text-fg"
              aria-label="Minimizar player"
              tabIndex={open ? 0 : -1}
            >
              <X className="size-4" />
            </button>
          </div>
          <iframe
            key={current}
            title="Spotify"
            src={spotifyEmbedUrl(current)}
            className="h-[152px] w-full rounded-xl border-0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {SPOTIFY_PRESETS.map((p) => (
              <button
                key={p.uri}
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => choose(p.uri)}
                aria-pressed={current === p.uri}
                title={p.mood}
                className={cn(
                  "rounded-md border px-2 py-1 text-[11px]",
                  current === p.uri
                    ? "border-pos/40 bg-pos/10 text-pos"
                    : "border-line text-muted hover:text-fg",
                )}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex gap-1.5">
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && playPasted()}
              tabIndex={open ? 0 : -1}
              placeholder="Cole o link da sua playlist do Spotify"
              aria-label="Link do Spotify"
              data-testid="music-link"
              className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white/[0.03] px-2.5 text-xs text-fg outline-none placeholder:text-subtle focus:border-white/25"
            />
            <button
              type="button"
              onClick={playPasted}
              tabIndex={open ? 0 : -1}
              className="h-8 rounded-lg border border-line px-2.5 text-xs text-fg hover:bg-white/[0.05]"
            >
              Tocar
            </button>
          </div>
          {error && <p className="mt-1.5 text-[11px] text-neg">{error}</p>}
          <p className="mt-2 text-[10.5px] text-subtle">
            Entre na sua conta do Spotify neste navegador para ouvir as músicas
            inteiras.{" "}
            <a
              href={spotifyOpenUrl(current)}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={open ? 0 : -1}
              className="text-info hover:underline"
            >
              Abrir no Spotify
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
