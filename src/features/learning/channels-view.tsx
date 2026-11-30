"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ExternalLink,
  Plus,
  Radio,
  RefreshCw,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { DataGate, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Badge, EmptyState, Panel } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { timeAgo } from "@/features/activity/describe";
import { useReadyData } from "@/hooks/app-data";
import { useNowMinute } from "@/hooks/use-client-store";
import { ApiClientError } from "@/lib/api/client";
import { useUpdateSettings, useVideos } from "@/lib/api/hooks";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/domain/dates";
import {
  CHANNEL_CATEGORY_LABELS,
  channelIdFromInput,
  channelLivesUrl,
  channelUrl,
  embedUrl,
  watchUrl,
  type ChannelCategory,
  type Video,
} from "@/lib/learning/videos";
import { shouldReduceMotion } from "@/lib/gsap";

function LiveBadge({ v }: { v: Video }) {
  if (v.live === "live")
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-neg px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
        <span className="size-1.5 animate-pulse rounded-full bg-white" /> AO
        VIVO
      </span>
    );
  if (v.live === "upcoming") return <Badge tone="warn">Agendada</Badge>;
  return null;
}

function Player({
  video,
  tz,
  onClose,
}: {
  video: Video;
  tz: string;
  onClose: () => void;
}) {
  // YouTube refuses to play inside a page opened from a local file (no referrer).
  const [inlinePlayer] = useState(
    () => document.documentElement.dataset.standalone !== "true" && window.location.protocol !== "file:",
  );
  return (
    <motion.section
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25 }}
      className="glass mb-4 overflow-hidden rounded-2xl"
      data-testid="video-player"
    >
      <div className="relative aspect-video w-full bg-black">
        {inlinePlayer ? (
          <iframe
            src={embedUrl(video.id)}
            title={video.title}
            className="absolute inset-0 size-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <a
            href={watchUrl(video.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="group absolute inset-0 grid place-items-center"
            data-testid="video-external"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail */}
            <img
              src={video.thumbnail.replace("mqdefault", "hqdefault")}
              alt=""
              className="absolute inset-0 size-full object-cover opacity-60"
            />
            <span className="relative rounded-xl bg-black/70 px-4 py-3 text-center text-sm text-white backdrop-blur">
              Assistir no YouTube
              <span className="mt-0.5 block text-[11px] text-white/70">
                Neste arquivo o YouTube não deixa tocar dentro da página
              </span>
            </span>
          </a>
        )}
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <LiveBadge v={video} />
            <p className="text-sm font-semibold text-fg">{video.title}</p>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {video.channelName} · {formatDateTime(video.publishedAt, tz)}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={watchUrl(video.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-muted hover:text-fg"
          >
            Abrir no YouTube <ExternalLink className="size-3.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring grid size-8 place-items-center rounded-lg border border-line text-muted hover:text-fg"
            aria-label="Fechar vídeo"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}

function VideoCard({
  v,
  now,
  onPlay,
}: {
  v: Video;
  now: number;
  onPlay: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className="focus-ring group overflow-hidden rounded-xl border border-line bg-white/[0.02] text-left transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-line-strong"
      data-testid="video-card"
    >
      <div className="relative aspect-video overflow-hidden bg-white/[0.04]">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail, no optimisation needed */}
        <img
          src={v.thumbnail}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <span className="absolute top-2 left-2">
          <LiveBadge v={v} />
        </span>
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-[13px] leading-snug font-medium text-fg">
          {v.title}
        </p>
        <p className="mt-1 text-[11px] text-subtle">
          {v.channelName} · {timeAgo(v.publishedAt, now || undefined)}
        </p>
      </div>
    </button>
  );
}

function ChannelsContent() {
  const { settings, rawSettings } = useReadyData();
  const tz = settings.timezone;
  const feed = useVideos();
  const update = useUpdateSettings();
  const toast = useToast();
  const now = useNowMinute();
  const [playing, setPlaying] = useState<Video | null>(null);
  const [category, setCategory] = useState<ChannelCategory | "todos">("todos");
  const [channel, setChannel] = useState<string>("");
  const [link, setLink] = useState("");
  const [name, setName] = useState("");
  const [shown, setShown] = useState(24);
  const [addError, setAddError] = useState<string | null>(null);

  const f = feed.data;
  const byChannel = useMemo(
    () => new Map((f?.channels ?? []).map((c) => [c.id, c])),
    [f],
  );
  const videos = (f?.videos ?? []).filter(
    (v) =>
      (category === "todos" ||
        byChannel.get(v.channelId)?.category === category) &&
      (!channel || v.channelId === channel),
  );
  const live = (f?.videos ?? []).filter(
    (v) => v.live === "live" || v.live === "upcoming",
  );
  const categories = (
    ["todos", "mercado", "trade", "ferramentas", "meus"] as const
  ).filter((c) => c === "todos" || f?.channels.some((ch) => ch.category === c));

  const play = (v: Video) => {
    setPlaying(v);
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion() ? "auto" : "smooth",
    });
  };

  const addChannel = async () => {
    setAddError(null);
    const id = channelIdFromInput(link);
    if (!id)
      return setAddError(
        "Cole o link do canal no formato youtube.com/channel/UC… (no YouTube: Compartilhar canal › Copiar ID do canal).",
      );
    if (
      rawSettings.youtubeChannels.some((c) => c.id === id) ||
      f?.channels.some((c) => c.id === id)
    )
      return setAddError("Esse canal já está na lista.");
    try {
      await update.mutateAsync({
        youtubeChannels: [
          ...rawSettings.youtubeChannels,
          { id, name: name.trim() || "Meu canal" },
        ],
      });
      setLink("");
      setName("");
      toast.success("Canal adicionado", "Os vídeos aparecem em instantes.");
      void feed.refetch();
    } catch (err) {
      setAddError(
        err instanceof ApiClientError
          ? err.message
          : "Não foi possível adicionar.",
      );
    }
  };

  const removeChannel = (id: string) =>
    update.mutate(
      {
        youtubeChannels: rawSettings.youtubeChannels.filter((c) => c.id !== id),
      },
      { onSuccess: () => void feed.refetch() },
    );

  return (
    <>
      <PageHeader
        title="Canais e lives"
        description="Lives de mercado, análises e aulas de quem explica o raciocínio. Assista aqui dentro, sem sair do painel."
        actions={
          <Button
            variant="ghost"
            size="sm"
            icon={
              <RefreshCw
                className={cn("size-4", feed.isFetching && "animate-spin")}
              />
            }
            onClick={() => feed.refetch()}
          >
            Atualizar
          </Button>
        }
      />

      <AnimatePresence>
        {playing && (
          <Player
            key={playing.id}
            video={playing}
            tz={tz}
            onClose={() => setPlaying(null)}
          />
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
        <div className="grid min-w-0 content-start gap-4">
          <Panel
            title={
              <span className="inline-flex items-center gap-2">
                <Radio className="size-4 text-neg" /> Ao vivo e agendadas
              </span>
            }
            data-testid="lives"
          >
            {!f ? (
              <div className="skeleton h-24 rounded-xl" />
            ) : !f.liveStatus ? (
              <p className="text-sm text-muted">
                Para saber quem está ao vivo neste momento, o servidor precisa
                de uma chave gratuita da API do YouTube (YOUTUBE_API_KEY).
                Enquanto isso, use o botão{" "}
                <strong className="text-fg">Lives</strong> de cada canal ao
                lado, que abre a página de transmissões dele.
              </p>
            ) : live.length === 0 ? (
              <p className="text-sm text-muted">
                Nenhum dos canais está ao vivo ou com live agendada agora.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {live.map((v) => (
                  <VideoCard
                    key={v.id}
                    v={v}
                    now={now}
                    onPlay={() => play(v)}
                  />
                ))}
              </div>
            )}
          </Panel>

          <Panel
            title="Vídeos recentes"
            subtitle={
              f
                ? `${f.videos.length} vídeos dos canais acompanhados`
                : undefined
            }
          >
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => {
                    setCategory(c);
                    setChannel("");
                  }}
                  className={cn(
                    "focus-ring h-7 rounded-md border px-2.5 text-xs",
                    category === c
                      ? "border-white/20 bg-white/[0.09] text-fg"
                      : "border-line text-muted hover:text-fg",
                  )}
                >
                  {c === "todos" ? "Todos" : CHANNEL_CATEGORY_LABELS[c]}
                </button>
              ))}
              <select
                aria-label="Filtrar por canal"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="focus-ring ml-auto h-7 rounded-md border border-line bg-[#0b0e13] px-2 text-xs text-muted"
              >
                <option value="">Todos os canais</option>
                {f?.channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {feed.isPending ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="skeleton aspect-video rounded-xl" />
                ))}
              </div>
            ) : videos.length === 0 ? (
              <EmptyState
                icon={<Tv className="size-5" />}
                title="Nenhum vídeo"
                description={
                  feed.error
                    ? "Não foi possível carregar os vídeos agora."
                    : "Nenhum vídeo com esse filtro."
                }
              />
            ) : (
              <div
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                data-testid="video-grid"
              >
                {videos.slice(0, shown).map((v) => (
                  <VideoCard
                    key={v.id}
                    v={v}
                    now={now}
                    onPlay={() => play(v)}
                  />
                ))}
              </div>
            )}
            {videos.length > shown && (
              <div className="mt-3 text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShown((n) => n + 24)}
                >
                  Mostrar mais ({videos.length - shown})
                </Button>
              </div>
            )}
          </Panel>
        </div>

        <div className="grid min-w-0 content-start gap-4">
          <Panel
            title="Canais"
            subtitle="Canais de corretoras, research e educadores. Ficaram de fora canais que divulgam corretoras não autorizadas."
            data-testid="channel-list"
          >
            <ul className="space-y-3">
              {f?.channels.map((c) => (
                <li
                  key={c.id}
                  className="rounded-xl border border-line bg-white/[0.02] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            c.ok ? "bg-pos" : "bg-neg",
                          )}
                          title={
                            c.ok ? "Feed carregado" : "Feed indisponível agora"
                          }
                        />
                        {c.name}
                      </p>
                      <p className="text-[11px] text-subtle">
                        {CHANNEL_CATEGORY_LABELS[c.category]}
                      </p>
                    </div>
                    {c.category === "meus" && (
                      <button
                        type="button"
                        onClick={() => removeChannel(c.id)}
                        className="text-subtle hover:text-neg"
                        aria-label={`Remover ${c.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted">{c.about}</p>
                  <div className="mt-2 flex gap-3 text-xs">
                    <a
                      href={channelLivesUrl(c.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-neg hover:underline"
                    >
                      <Radio className="size-3" /> Lives
                    </a>
                    <a
                      href={channelUrl(c.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-info hover:underline"
                    >
                      Canal <ExternalLink className="size-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setChannel(c.id)}
                      className="text-muted hover:text-fg"
                    >
                      Ver vídeos
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel
            title="Adicionar um canal"
            subtitle="Siga também quem você já acompanha"
          >
            <div className="grid gap-3">
              <Field
                label="Link do canal"
                hint="youtube.com/channel/UC… ou o ID do canal"
              >
                {(id) => (
                  <Input
                    id={id}
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="https://www.youtube.com/channel/UC…"
                    name="channelLink"
                  />
                )}
              </Field>
              <Field label="Nome" optional>
                {(id) => (
                  <Input
                    id={id}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Meu professor"
                    name="channelName"
                  />
                )}
              </Field>
              {addError && <p className="text-xs text-neg">{addError}</p>}
              <Button
                variant="secondary"
                icon={<Plus className="size-4" />}
                onClick={addChannel}
                loading={update.isPending}
                data-testid="channel-add"
              >
                Adicionar canal
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

export function ChannelsView() {
  return (
    <DataGate>
      <ChannelsContent />
    </DataGate>
  );
}
