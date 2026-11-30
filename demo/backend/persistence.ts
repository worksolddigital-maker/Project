/**
 * Where the standalone demo keeps its data.
 *
 * 1. "cloud"  — inside the Claude viewer, the artifact's private per-person
 *               store (`data/users/<id>/`): only the viewer can read it, and
 *               it survives across devices and visits. A copy is also kept
 *               in browser storage.
 * 2. "local"  — browser storage (opened as a file, or the store is unavailable).
 * 3. "memory" — nothing persists (storage blocked).
 *
 * The whole demo state is one JSON document. In the cloud it is split into
 * chunks below the store's 256 KiB document limit and written as a new
 * "generation" before the pointer document flips, so a half-finished save
 * never corrupts the previous one.
 *
 * The browser copy remembers whether it still has to reach the cloud
 * ("pending"): changes made while the account store was unreachable are
 * merged into it on the next visit instead of being lost.
 */

export type PersistenceMode = "cloud" | "local" | "memory";

export interface Persistence {
  mode: PersistenceMode;
  save(json: string): Promise<void>;
  /**
   * Writes the browser copy right away (synchronously), so a change survives
   * closing or reloading the page before the regular save finishes.
   */
  stash(json: string): void;
}

const LOCAL_KEY = "trading-desk-demo:v1";
const CHUNK_CHARS = 60_000; // ≤ 180 KB even if every char took 3 bytes
/** The viewer answers `use()` within 10 s at most; give slow phones some slack. */
const VIEWER_WAIT_MS = 25_000;
const READ_TIMEOUT_MS = 12_000;
const TRIES = 3;

interface DocSnap {
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}
interface DocRef {
  get(): Promise<DocSnap>;
  set(data: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
}
interface DbApi {
  collection(path: string): { doc(id: string): DocRef };
}
interface UserApi {
  id(): Promise<string | null>;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = window.setTimeout(() => reject(new Error("timeout")), ms);
    p.then(
      (v) => {
        window.clearTimeout(t);
        resolve(v);
      },
      (e) => {
        window.clearTimeout(t);
        reject(e);
      },
    );
  });
}

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Retries a flaky call a few times with a growing pause. */
async function retry<T>(fn: () => Promise<T>, tries = TRIES): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (i < tries - 1) await sleep(800 * (i + 1));
    }
  }
  throw last;
}

/* ------------------------------ Browser storage ------------------------------ */

export interface LocalCopy {
  state: string;
  /** Written while the account store was unreachable: still has to be merged into it. */
  pending: boolean;
  /** Claude account the copy belongs to (absent outside the viewer and in older copies). */
  owner?: string;
  /**
   * Version of the account store this copy continues from (null: the store was
   * empty; absent: unknown). When the store is still at that version, the copy
   * is simply the newer state, deletions and edits included.
   */
  base?: string | null;
}

function localAvailable(): boolean {
  try {
    const probe = `${LOCAL_KEY}:probe`;
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

function readLocal(): LocalCopy | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { __wrapper?: 2; pending?: boolean; state?: string; owner?: string; base?: string | null };
    // Older versions stored the bare state: treat it as not yet in the cloud.
    if (parsed && parsed.__wrapper === 2 && typeof parsed.state === "string")
      return {
        state: parsed.state,
        pending: !!parsed.pending,
        owner: typeof parsed.owner === "string" ? parsed.owner : undefined,
        base: typeof parsed.base === "string" || parsed.base === null ? parsed.base : undefined,
      };
    return { state: raw, pending: true };
  } catch {
    return null;
  }
}

function writeLocal(json: string, pending: boolean, owner?: string, base?: string | null): boolean {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify({ __wrapper: 2, pending, owner, base, state: json }));
    return true;
  } catch {
    return false;
  }
}

/* -------------------------------- Account store ------------------------------ */

interface CloudStore {
  uid: string;
  /** Version of what is saved (changes on every save; null when nothing is). */
  rev(): string | null;
  load(): Promise<string | null>;
  save(json: string): Promise<void>;
}

async function connectCloud(): Promise<CloudStore | null> {
  const runtime = window.claude;
  if (!runtime?.use) return null;
  const [db, user] = (await withTimeout(Promise.all([runtime.use("db"), runtime.use("user")]), VIEWER_WAIT_MS)) as [DbApi | null, UserApi | null];
  if (!db || !user) return null;
  const uid = await withTimeout(user.id(), READ_TIMEOUT_MS);
  if (!uid) return null;
  const col = db.collection(`data/users/${uid}`);
  let gen = 0;
  let counts: Record<string, number> = {};
  let rev: string | null = null;

  const load = async () => {
    const meta = await withTimeout(col.doc("meta").get(), READ_TIMEOUT_MS);
    if (!meta.exists) return null;
    const m = meta.data() as { gen: number; n: number; counts?: Record<string, number>; savedAt?: string };
    gen = m.gen;
    rev = `${m.gen}:${m.savedAt ?? ""}`;
    counts = m.counts ?? { [`g${m.gen}`]: m.n };
    const parts = await withTimeout(Promise.all(Array.from({ length: m.n }, (_, i) => col.doc(`g${m.gen}-${i}`).get())), READ_TIMEOUT_MS);
    if (parts.some((p) => !p.exists)) throw new Error("incomplete");
    return parts.map((p) => String(p.data()?.d ?? "")).join("");
  };

  const save = async (json: string) => {
    const chunks: string[] = [];
    for (let i = 0; i < json.length; i += CHUNK_CHARS) chunks.push(json.slice(i, i + CHUNK_CHARS));
    if (!chunks.length) chunks.push("");
    const next = gen === 0 ? 1 : 0;
    // One write at a time keeps within the store's write budget.
    for (let i = 0; i < chunks.length; i++) await col.doc(`g${next}-${i}`).set({ d: chunks[i] });
    const stale = counts[`g${next}`] ?? 0;
    counts = { ...counts, [`g${next}`]: chunks.length };
    const savedAt = new Date().toISOString();
    await col.doc("meta").set({ gen: next, n: chunks.length, counts, savedAt, v: 1 });
    gen = next;
    rev = `${next}:${savedAt}`;
    for (let i = chunks.length; i < stale; i++) await col.doc(`g${next}-${i}`).delete().catch(() => undefined);
  };

  return { uid, rev: () => rev, load, save };
}

/* ---------------------------------- Opening ---------------------------------- */

export interface OpenResult {
  persistence: Persistence;
  /** State read from the account store (null when empty or not used). */
  cloudJson: string | null;
  /** Browser copy (used alone outside the viewer, merged when pending inside it). */
  local: LocalCopy | null;
  /** The account store exists but could not be read: never start from an empty state then. */
  cloudFailed: boolean;
  /** Inside the Claude viewer but without the account store (e.g. a viewer that does not offer it). */
  viewerWithoutCloud: boolean;
  /** Claude account of the person viewing, when the viewer said. */
  uid: string | null;
  /** Version of what the account store holds (see LocalCopy.base). */
  cloudRev: string | null;
  warning: string | null;
}

function localPersistence(pendingForCloud: boolean, owner?: string, base?: string | null): Persistence {
  return {
    mode: "local",
    save: async (json) => {
      if (!writeLocal(json, pendingForCloud, owner, base)) {
        const err = new Error("quota") as Error & { code?: string };
        err.code = "quota_exceeded";
        throw err;
      }
    },
    stash: (json) => void writeLocal(json, pendingForCloud, owner, base),
  };
}

const memoryPersistence = (): Persistence => ({ mode: "memory", save: async () => {}, stash: () => {} });

/** Picks the best available store and reads what was saved in it. */
export async function openPersistence(): Promise<OpenResult> {
  const hasLocal = localAvailable();
  const local = hasLocal ? readLocal() : null;
  const inViewer = !!window.claude?.use;
  const plain = { cloudJson: null, cloudFailed: false, viewerWithoutCloud: false, uid: null, cloudRev: null, warning: null };

  if (inViewer) {
    let cloud: CloudStore | null = null;
    try {
      cloud = await connectCloud();
    } catch {
      cloud = null;
    }
    if (cloud) {
      try {
        const cloudJson = await retry(() => cloud.load());
        const store = cloud;
        return {
          persistence: {
            mode: "cloud",
            save: async (json) => {
              const base = store.rev();
              try {
                await retry(() => store.save(json));
                writeLocal(json, false, store.uid, store.rev());
              } catch (err) {
                // Keep the change in this browser; it reaches the account on the next visit.
                writeLocal(json, true, store.uid, base);
                throw err;
              }
            },
            // Until the account store confirms, the browser copy is the newest state.
            stash: (json) => void writeLocal(json, true, store.uid, store.rev()),
          },
          cloudJson,
          // Another person's copy (shared browser) is never shown or merged.
          local: local && (!local.owner || local.owner === store.uid) ? local : null,
          cloudFailed: false,
          viewerWithoutCloud: false,
          uid: store.uid,
          cloudRev: store.rev(),
          warning: null,
        };
      } catch {
        // The account store answered but its data could not be read.
        const mine = local && (!local.owner || local.owner === cloud.uid) ? local : null;
        return {
          persistence: hasLocal ? localPersistence(true, cloud.uid, mine?.base) : memoryPersistence(),
          cloudJson: null,
          local: mine,
          cloudFailed: true,
          viewerWithoutCloud: false,
          uid: cloud.uid,
          cloudRev: null,
          warning: mine
            ? "Não foi possível ler os dados da sua conta Claude agora. Você está vendo a cópia salva neste navegador; ela será enviada para a conta na próxima visita."
            : null,
        };
      }
    }
    return { ...plain, persistence: hasLocal ? localPersistence(true, local?.owner, local?.base) : memoryPersistence(), local, viewerWithoutCloud: true };
  }

  if (hasLocal) return { ...plain, persistence: localPersistence(false), local };
  return {
    ...plain,
    persistence: memoryPersistence(),
    local: null,
    warning: "O armazenamento está bloqueado neste navegador: os dados serão perdidos ao fechar a página.",
  };
}
