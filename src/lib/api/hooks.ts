"use client";

import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type {
  CashMovement,
  JournalEntry,
  PublicUser,
  Strategy,
  Trade,
  UserSettings,
} from "@/lib/domain/types";
import type { CourseProgress } from "@/lib/learning/course";
import type { VideoFeed } from "@/lib/learning/videos";
import type { ExplanationResult } from "@/lib/market/explain";
import type { Sheet, SheetData, SheetSummary } from "@/lib/sheets/formula";
import type { MarketSnapshot } from "@/lib/market/types";
import type { AuditEvent, SessionInfo } from "@/lib/security";
import type { CashMovementInput, JournalInput, SettingsUpdate, TradeInput } from "@/lib/validation/schemas";
import { api } from "@/lib/api/client";

export const qk = {
  me: ["me"] as const,
  settings: ["settings"] as const,
  trades: ["trades"] as const,
  cash: ["cash"] as const,
  strategies: ["strategies"] as const,
  journal: ["journal"] as const,
  audit: (kind: "security" | "activity") => ["audit", kind] as const,
  sessions: ["sessions"] as const,
  market: ["market"] as const,
  course: ["course"] as const,
  videos: ["videos"] as const,
  sheets: ["sheets"] as const,
  sheet: (id: string) => ["sheets", id] as const,
};

/* ------------------------------ Learning hub ------------------------------ */

export const useCourseProgress = () =>
  useQuery({ queryKey: qk.course, queryFn: () => api<{ progress: CourseProgress }>("/api/course/progress").then((r) => r.progress) });

export function useSetLessonProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { lessonId: string; completed: boolean; score: number | null }) =>
      api<{ progress: CourseProgress }>("/api/course/progress", { method: "PUT", json: input }).then((r) => r.progress),
    onSuccess: (progress) => qc.setQueryData(qk.course, progress),
  });
}

/** Videos refresh every 5 minutes while the page is open (the server caches each channel). */
export const useVideos = () =>
  useQuery({ queryKey: qk.videos, queryFn: () => api<{ feed: VideoFeed }>("/api/videos").then((r) => r.feed), refetchInterval: 5 * 60_000, staleTime: 60_000 });

export const useSheets = () => useQuery({ queryKey: qk.sheets, queryFn: () => api<{ sheets: SheetSummary[] }>("/api/sheets").then((r) => r.sheets) });

export const useSheet = (id: string | null) =>
  useQuery({ queryKey: qk.sheet(id ?? ""), queryFn: () => api<{ sheet: Sheet }>(`/api/sheets/${id}`).then((r) => r.sheet), enabled: !!id, staleTime: Number.POSITIVE_INFINITY });

export function useCreateSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; data: SheetData }) => api<{ sheet: Sheet }>("/api/sheets", { method: "POST", json: input }).then((r) => r.sheet),
    onSuccess: (sheet) => {
      qc.setQueryData(qk.sheet(sheet.id), sheet);
      void qc.invalidateQueries({ queryKey: qk.sheets, exact: true });
    },
  });
}

export function useUpdateSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string; name?: string; data?: SheetData }) => api<{ sheet: Sheet }>(`/api/sheets/${id}`, { method: "PATCH", json: input }).then((r) => r.sheet),
    onSuccess: (sheet) => {
      qc.setQueryData(qk.sheet(sheet.id), sheet);
      qc.setQueryData<SheetSummary[]>(qk.sheets, (list) => list?.map((x) => (x.id === sheet.id ? { id: sheet.id, name: sheet.name, updatedAt: sheet.updatedAt } : x)));
    },
  });
}

export function useDeleteSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/api/sheets/${id}`, { method: "DELETE" }),
    onSuccess: (_r, id) => {
      qc.setQueryData<SheetSummary[]>(qk.sheets, (list) => list?.filter((x) => x.id !== id));
      qc.removeQueries({ queryKey: qk.sheet(id) });
    },
  });
}

/** Market panel: refreshed every minute while the tab is visible (the server caches each source). */
export const useMarket = (opts: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: qk.market,
    queryFn: () => api<{ market: MarketSnapshot }>("/api/market").then((r) => r.market),
    refetchInterval: 60_000,
    staleTime: 30_000,
    enabled: opts.enabled ?? true,
  });

export const useExplainMarket = () =>
  useMutation({
    mutationFn: (focus: string | null) =>
      api<{ result: ExplanationResult }>("/api/market/explain", { method: "POST", json: { focus } }).then((r) => r.result),
  });

export const useMe = () =>
  useQuery({ queryKey: qk.me, queryFn: () => api<{ user: PublicUser }>("/api/auth/me").then((r) => r.user) });

export const useSettings = () =>
  useQuery({
    queryKey: qk.settings,
    queryFn: () => api<{ settings: UserSettings }>("/api/settings").then((r) => r.settings),
  });

export const useTrades = () =>
  useQuery({ queryKey: qk.trades, queryFn: () => api<{ trades: Trade[] }>("/api/trades").then((r) => r.trades) });

export const useCash = () =>
  useQuery({
    queryKey: qk.cash,
    queryFn: () => api<{ movements: CashMovement[] }>("/api/cash-movements").then((r) => r.movements),
  });

export const useStrategies = () =>
  useQuery({
    queryKey: qk.strategies,
    queryFn: () => api<{ strategies: Strategy[] }>("/api/strategies").then((r) => r.strategies),
  });

export const useJournal = () =>
  useQuery({
    queryKey: qk.journal,
    queryFn: () => api<{ entries: JournalEntry[] }>("/api/journal").then((r) => r.entries),
  });

export const useAudit = (kind: "security" | "activity", opts: { refetchInterval?: number; limit?: number } = {}) =>
  useQuery({
    queryKey: qk.audit(kind),
    queryFn: () => api<{ events: AuditEvent[] }>(`/api/audit?kind=${kind}&limit=${opts.limit ?? 40}`).then((r) => r.events),
    refetchInterval: opts.refetchInterval,
  });

export const useSessions = () =>
  useQuery({ queryKey: qk.sessions, queryFn: () => api<{ sessions: SessionInfo[] }>("/api/account/sessions").then((r) => r.sessions) });

/** After a write, refresh the touched collections and the activity log. */
function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: QueryKey[]) => Promise.all([...keys, ["audit"]].map((k) => qc.invalidateQueries({ queryKey: k })));
}

/* --------------------------------- Trades --------------------------------- */

export function useSaveTrade() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: TradeInput }) =>
      id
        ? api<{ trade: Trade }>(`/api/trades/${id}`, { method: "PATCH", json: input }).then((r) => r.trade)
        : api<{ trade: Trade }>("/api/trades", { method: "POST", json: input }).then((r) => r.trade),
    onSuccess: () => invalidate(qk.trades),
  });
}

export function useDeleteTrade() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => api(`/api/trades/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(qk.trades, qk.journal),
  });
}

export function useDeleteAllTrades() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (password: string) =>
      api<{ deleted: number }>("/api/trades", { method: "DELETE", json: { confirmation: "EXCLUIR", password } }),
    onSuccess: () => invalidate(qk.trades, qk.journal),
  });
}

/* ------------------------------ Cash movements ----------------------------- */

export function useSaveCash() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CashMovementInput }) =>
      id
        ? api(`/api/cash-movements/${id}`, { method: "PATCH", json: input })
        : api("/api/cash-movements", { method: "POST", json: input }),
    onSuccess: () => invalidate(qk.cash),
  });
}

export function useDeleteCash() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => api(`/api/cash-movements/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(qk.cash),
  });
}

/* --------------------------------- Settings -------------------------------- */

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: SettingsUpdate) =>
      api<{ settings: UserSettings }>("/api/settings", { method: "PATCH", json: patch }).then((r) => r.settings),
    onSuccess: (settings) => {
      qc.setQueryData(qk.settings, settings);
      void qc.invalidateQueries({ queryKey: ["audit"] });
    },
  });
}

/* -------------------------------- Strategies ------------------------------- */

export function useSaveStrategy() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: { name: string; description: string } }) =>
      id
        ? api<{ strategy: Strategy }>(`/api/strategies/${id}`, { method: "PATCH", json: input }).then((r) => r.strategy)
        : api<{ strategy: Strategy }>("/api/strategies", { method: "POST", json: input }).then((r) => r.strategy),
    onSuccess: () => invalidate(qk.strategies),
  });
}

export function useDeleteStrategy() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => api(`/api/strategies/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(qk.strategies, qk.trades, qk.journal),
  });
}

/* --------------------------------- Journal --------------------------------- */

export function useSaveJournal() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: JournalInput }) =>
      id
        ? api(`/api/journal/${id}`, { method: "PATCH", json: input })
        : api("/api/journal", { method: "POST", json: input }),
    onSuccess: () => invalidate(qk.journal),
  });
}

export function useDeleteJournal() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => api(`/api/journal/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(qk.journal),
  });
}

/* --------------------------------- Account --------------------------------- */

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; email: string }) =>
      api<{ user: PublicUser }>("/api/account", { method: "PATCH", json: input }).then((r) => r.user),
    onSuccess: (user) => qc.setQueryData(qk.me, user),
  });
}

export function useRevokeSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      // "others" ends every session except this one.
      await api(id === "others" ? "/api/account/sessions" : `/api/account/sessions/${id}`, { method: "DELETE" });
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: qk.sessions }), qc.invalidateQueries({ queryKey: ["audit"] })]),
  });
}

export function useInvalidateAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}
