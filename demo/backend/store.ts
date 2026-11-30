import type { CashMovement, JournalEntry, Strategy, Trade, UserSettings } from "@/lib/domain/types";
import type { CourseProgress } from "@/lib/learning/course";
import type { Sheet } from "@/lib/sheets/formula";
import type { AuditEvent } from "@/lib/security";
import { notify } from "../notices";
import { openPersistence, type Persistence, type PersistenceMode } from "./persistence";

export interface Account {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  example?: boolean;
  /* Security fields (absent in data saved by older versions of the demo). */
  failedLoginCount?: number;
  lockedUntil?: string | null;
  lastLoginAt?: string | null;
  passwordChangedAt?: string | null;
}

type Owned<T> = T & { accountId: string };

export interface DemoState {
  version: 1;
  session: string | null;
  /** When the current sign-in started (the demo has a single browser session). */
  sessionStartedAt?: string;
  sessionLastSeenAt?: string;
  /** Short fingerprint shown in the sessions list. */
  sessionId?: string;
  /** "Manter conectado" (default). `false`: the session ends after the idle limit. */
  sessionPersistent?: boolean;
  accounts: Account[];
  settings: Record<string, UserSettings>;
  trades: Owned<Trade>[];
  cash: Owned<CashMovement>[];
  strategies: Owned<Strategy>[];
  journal: Owned<JournalEntry>[];
  audit?: Owned<AuditEvent>[];
  /** Course progress per account. */
  progress?: Record<string, CourseProgress>;
  sheets?: Owned<Sheet>[];
}

export const emptyState = (): DemoState => ({
  version: 1,
  session: null,
  accounts: [],
  settings: {},
  trades: [],
  cash: [],
  strategies: [],
  journal: [],
  audit: [],
});

let state: DemoState = emptyState();
let persistence: Persistence | null = null;
let ready: Promise<void> | null = null;

export type SaveStatus = "idle" | "saving" | "saved" | "error";
let saveStatus: SaveStatus = "idle";
const statusListeners = new Set<() => void>();
const setStatus = (s: SaveStatus) => {
  saveStatus = s;
  statusListeners.forEach((l) => l());
};
export const getSaveStatus = () => saveStatus;
export const subscribeSaveStatus = (cb: () => void) => {
  statusListeners.add(cb);
  return () => statusListeners.delete(cb);
};
export const getPersistenceMode = (): PersistenceMode | null => persistence?.mode ?? null;

function isState(v: unknown): v is DemoState {
  const s = v as DemoState;
  return !!s && s.version === 1 && Array.isArray(s.accounts) && Array.isArray(s.trades) && typeof s.settings === "object";
}

function parseState(json: string | null | undefined): DemoState | null {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json);
    return isState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Joins data saved while the account store was unreachable into the account
 * store's state. Accounts with the same e-mail are the same person: their
 * records move to the existing account instead of creating a duplicate.
 */
export function mergeStates(primary: DemoState, extra: DemoState): DemoState {
  const out = JSON.parse(JSON.stringify(primary)) as DemoState;
  const idMap = new Map<string, string>();
  for (const a of extra.accounts) {
    const same = out.accounts.find((x) => x.id === a.id) ?? out.accounts.find((x) => x.email.toLowerCase() === a.email.toLowerCase());
    if (same) {
      idMap.set(a.id, same.id);
      continue;
    }
    out.accounts.push(a);
    idMap.set(a.id, a.id);
    if (extra.settings[a.id]) out.settings[a.id] = extra.settings[a.id];
  }
  const owned = <T extends { id: string; accountId: string }>(base: T[] | undefined, more: T[] | undefined): T[] => {
    const ids = new Set((base ?? []).map((x) => x.id));
    return [...(base ?? []), ...(more ?? []).filter((x) => !ids.has(x.id)).map((x) => ({ ...x, accountId: idMap.get(x.accountId) ?? x.accountId }))];
  };
  out.trades = owned(out.trades, extra.trades);
  out.cash = owned(out.cash, extra.cash);
  out.strategies = owned(out.strategies, extra.strategies);
  out.journal = owned(out.journal, extra.journal);
  out.sheets = owned(out.sheets, extra.sheets);
  out.audit = owned(out.audit, extra.audit);
  for (const [accountId, lessons] of Object.entries(extra.progress ?? {})) {
    const target = idMap.get(accountId) ?? accountId;
    out.progress = { ...(out.progress ?? {}), [target]: { ...lessons, ...(out.progress?.[target] ?? {}) } };
  }
  if (!out.session && extra.session && idMap.has(extra.session)) {
    out.session = idMap.get(extra.session)!;
    out.sessionId = extra.sessionId;
    out.sessionStartedAt = extra.sessionStartedAt;
    out.sessionLastSeenAt = extra.sessionLastSeenAt;
    out.sessionPersistent = extra.sessionPersistent;
  }
  return out;
}

/** Why the screens may need to explain where the data is (null when all is fine). */
export type StorageIssue = "blocked" | "viewer-without-cloud" | null;
let storageIssue: StorageIssue = null;
export const getStorageIssue = () => storageIssue;

/** Loads saved data once; every API call awaits this. */
export function initStore(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const opened = await openPersistence();
      persistence = opened.persistence;
      const cloud = parseState(opened.cloudJson);
      const local = parseState(opened.local?.state);
      if (opened.cloudJson && !cloud) notify("Os dados salvos estavam ilegíveis e foram ignorados.", "warning");

      if (opened.persistence.mode === "cloud") {
        const copy = opened.local;
        if (local && copy?.pending && local.accounts.length) {
          // Changes that had not reached the account yet (page closed mid-save, store unreachable).
          // If nothing else was saved since, the browser copy is simply the newer state;
          // otherwise both are joined, the same e-mail being the same person.
          state = copy.base !== undefined && copy.base === opened.cloudRev ? local : cloud ? mergeStates(cloud, local) : local;
          void flush();
        } else if (local && !cloud && local.accounts.length) {
          // The store reports nothing saved although this browser saved there: restore, never lose.
          state = local;
          void flush();
        } else if (cloud) {
          state = cloud;
        }
      } else if (local) {
        state = local;
      }

      if (opened.cloudFailed && !local) storageIssue = "blocked";
      else if (opened.viewerWithoutCloud) storageIssue = "viewer-without-cloud";
      if (opened.warning) notify(opened.warning, "warning");
    })();
  }
  return ready;
}

export const getState = () => state;

let timer: number | null = null;
let saving = false;
let dirty = false;

async function flush() {
  if (!persistence) return;
  if (saving) {
    dirty = true;
    return;
  }
  saving = true;
  dirty = false;
  setStatus("saving");
  try {
    await persistence.save(JSON.stringify(state));
    setStatus("saved");
  } catch (err) {
    setStatus("error");
    const code = (err as { code?: string })?.code;
    notify(
      code === "quota_exceeded"
        ? "O espaço de armazenamento da demo acabou. Exclua operações ou apague os dados da demo."
        : persistence.mode === "cloud"
          ? "Não foi possível salvar na sua conta Claude agora. As alterações ficaram guardadas neste navegador e serão enviadas na próxima visita."
          : "Não foi possível salvar as últimas alterações. Elas continuam na tela até você fechar a página.",
      "error",
    );
  } finally {
    saving = false;
    if (dirty) void flush();
  }
}

/** Applies a change, keeps it in this browser at once and schedules a coalesced save. */
export function mutate(fn: (s: DemoState) => void) {
  fn(state);
  // Closing or reloading right after signing up must not lose the account.
  persistence?.stash(JSON.stringify(state));
  if (timer) window.clearTimeout(timer);
  setStatus("saving");
  timer = window.setTimeout(() => {
    timer = null;
    void flush();
  }, 350);
}

export function replaceState(next: DemoState) {
  mutate((s) => Object.assign(s, next));
}
