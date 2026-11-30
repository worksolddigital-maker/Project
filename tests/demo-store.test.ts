/**
 * The standalone demo must never "forget" an account: these tests boot its
 * in-browser backend against a fake browser storage and a fake Claude account
 * store (the artifact `db` and `user` capabilities).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DemoState } from "../demo/backend/store";

type Doc = Record<string, unknown>;

class FakeStorage {
  map = new Map<string, string>();
  getItem = (k: string) => this.map.get(k) ?? null;
  setItem = (k: string, v: string) => void this.map.set(k, v);
  removeItem = (k: string) => void this.map.delete(k);
}

interface FakeDb {
  docs: Map<string, Doc>;
  failReads: boolean;
  failWrites: boolean;
}

function fakeDb(): FakeDb {
  return { docs: new Map(), failReads: false, failWrites: false };
}

function runtime(db: FakeDb, uid: string, opts: { delayMs?: number; withDb?: boolean } = {}) {
  /** A closed page: its pending writes never arrive. */
  let closed = false;
  const dbApi = {
    collection: (path: string) => ({
      doc: (id: string) => {
        const key = `${path}/${id}`;
        return {
          get: async () => {
            if (db.failReads) throw new Error("unavailable");
            const d = db.docs.get(key);
            return { exists: !!d, data: () => d };
          },
          set: async (data: Doc) => {
            if (db.failWrites || closed) throw new Error("unavailable");
            db.docs.set(key, data);
          },
          delete: async () => void db.docs.delete(key),
        };
      },
    }),
  };
  const userApi = { id: async () => uid };
  return {
    close: () => void (closed = true),
    use: (name: string) =>
      new Promise((resolve) =>
        setTimeout(() => resolve(name === "db" ? (opts.withDb === false ? null : dbApi) : userApi), opts.delayMs ?? 0),
      ),
  };
}

interface Win {
  localStorage: FakeStorage;
  claude?: ReturnType<typeof runtime>;
  notices: string[];
}

function install(claude?: ReturnType<typeof runtime>, storage = new FakeStorage()): Win {
  const notices: string[] = [];
  const win = {
    localStorage: storage,
    claude,
    notices,
    setTimeout: (fn: () => void, ms?: number) => setTimeout(fn, ms),
    clearTimeout: (t: ReturnType<typeof setTimeout>) => clearTimeout(t),
    dispatchEvent: (e: Event) => {
      notices.push(String((e as CustomEvent<{ message: string }>).detail?.message ?? ""));
      return true;
    },
    location: { protocol: "https:" },
  };
  vi.stubGlobal("window", win);
  return win;
}

/** Fresh module state, as on a new visit. */
async function boot() {
  vi.resetModules();
  const store = await import("../demo/backend/store");
  const api = await import("../demo/backend/api");
  await store.initStore();
  return { store, api };
}

const PASSWORD = "Segura12345";

async function register(api: Awaited<ReturnType<typeof boot>>["api"], email = "ana@exemplo.com") {
  await api.handleRequest("/api/auth/register", { method: "POST", json: { name: "Ana", email, password: PASSWORD } });
}

/** Lets coalesced saves (350 ms) and retries run. */
const settle = () => new Promise((r) => setTimeout(r, 450));

function cloudState(db: FakeDb, uid: string): DemoState | null {
  const meta = db.docs.get(`data/users/${uid}/meta`) as { gen: number; n: number } | undefined;
  if (!meta) return null;
  const json = Array.from({ length: meta.n }, (_, i) => String(db.docs.get(`data/users/${uid}/g${meta.gen}-${i}`)?.d ?? "")).join("");
  return JSON.parse(json) as DemoState;
}

function localWrapper(win: Win) {
  const raw = win.localStorage.getItem("trading-desk-demo:v1");
  return raw ? (JSON.parse(raw) as { pending: boolean; owner?: string; state: string }) : null;
}

beforeEach(() => {
  vi.useRealTimers();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("mergeStates", () => {
  it("joins the same person by e-mail instead of duplicating the account", async () => {
    install();
    const { store } = await boot();
    const base = store.emptyState();
    base.accounts.push({ id: "cloud-1", name: "Ana", email: "Ana@Exemplo.com", salt: "s", passwordHash: "h", createdAt: "2026-01-01" });
    base.trades.push({ id: "t1", accountId: "cloud-1" } as DemoState["trades"][number]);
    const extra = store.emptyState();
    extra.accounts.push({ id: "local-1", name: "Ana", email: "ana@exemplo.com", salt: "x", passwordHash: "y", createdAt: "2026-02-01" });
    extra.accounts.push({ id: "local-2", name: "Bia", email: "bia@exemplo.com", salt: "x", passwordHash: "y", createdAt: "2026-02-01" });
    extra.trades.push({ id: "t2", accountId: "local-1" } as DemoState["trades"][number], { id: "t1", accountId: "local-1" } as DemoState["trades"][number]);
    extra.progress = { "local-1": { l1: { completedAt: "2026-02-02" } } } as unknown as DemoState["progress"];
    extra.session = "local-1";
    extra.sessionPersistent = true;

    const out = store.mergeStates(base, extra);
    expect(out.accounts.map((a) => a.id)).toEqual(["cloud-1", "local-2"]);
    expect(out.trades.map((t) => [t.id, t.accountId])).toEqual([
      ["t1", "cloud-1"],
      ["t2", "cloud-1"],
    ]);
    expect(Object.keys(out.progress ?? {})).toEqual(["cloud-1"]);
    expect(out.session).toBe("cloud-1");
    // The original is untouched.
    expect(base.trades).toHaveLength(1);
  });
});

describe("demo account storage", () => {
  it("keeps the account and the sign-in across visits in the Claude viewer", async () => {
    const db = fakeDb();
    const win = install(runtime(db, "u1"));
    let { api } = await boot();
    await register(api);
    await settle();
    expect(cloudState(db, "u1")?.accounts).toHaveLength(1);
    expect(localWrapper(win)).toMatchObject({ pending: false, owner: "u1" });

    // New visit, empty browser (another device): the account comes from the Claude account.
    install(runtime(db, "u1"));
    ({ api } = await boot());
    await expect(api.handleRequest("/api/auth/me")).resolves.toMatchObject({ user: { email: "ana@exemplo.com" } });
  });

  it("waits for a slow viewer instead of starting with no account", async () => {
    const db = fakeDb();
    install(runtime(db, "u1"));
    const { api } = await boot();
    await register(api);
    await settle();

    vi.useFakeTimers();
    install(runtime(db, "u1", { delayMs: 15_000 }));
    vi.resetModules();
    const store = await import("../demo/backend/store");
    const ready = store.initStore();
    await vi.advanceTimersByTimeAsync(16_000);
    await ready;
    vi.useRealTimers();
    expect(store.getState().accounts).toHaveLength(1);
    expect(store.getStorageIssue()).toBeNull();
  });

  it("shows a retry screen, never the sign-up, when the account store cannot be read", async () => {
    const db = fakeDb();
    install(runtime(db, "u1"));
    const { api } = await boot();
    await register(api);
    await settle();

    db.failReads = true;
    install(runtime(db, "u1")); // other device: nothing in this browser
    vi.useFakeTimers();
    vi.resetModules();
    const store = await import("../demo/backend/store");
    const ready = store.initStore();
    await vi.advanceTimersByTimeAsync(60_000);
    await ready;
    vi.useRealTimers();
    expect(store.getStorageIssue()).toBe("blocked");
  });

  it("uses this browser's copy when the account store fails, then sends it to the account", async () => {
    const db = fakeDb();
    const storage = new FakeStorage();
    install(runtime(db, "u1"), storage);
    let { api } = await boot();
    await register(api);
    await settle();

    db.failReads = true;
    db.failWrites = true;
    const win = install(runtime(db, "u1"), storage);
    vi.useFakeTimers();
    vi.resetModules();
    let store = await import("../demo/backend/store");
    const ready = store.initStore();
    await vi.advanceTimersByTimeAsync(60_000);
    await ready;
    vi.useRealTimers();
    expect(store.getStorageIssue()).toBeNull();
    expect(store.getState().accounts).toHaveLength(1);
    expect(win.notices.join(" ")).toContain("cópia salva neste navegador");

    // A change made meanwhile stays pending in the browser...
    api = await import("../demo/backend/api");
    await api.handleRequest("/api/strategies", { method: "POST", json: { name: "Rompimento", description: "" } });
    await settle();
    expect(localWrapper(win)?.pending).toBe(true);
    expect(cloudState(db, "u1")?.strategies ?? []).toHaveLength(0);

    // ...and reaches the account on the next visit that can write.
    db.failReads = false;
    db.failWrites = false;
    install(runtime(db, "u1"), storage);
    ({ store } = await boot());
    await settle();
    expect(store.getState().accounts).toHaveLength(1);
    expect(cloudState(db, "u1")?.strategies.map((x) => x.name)).toEqual(["Rompimento"]);
    expect(localWrapper(win)?.pending).toBe(false);
  });

  it("merges an account created while the store was unreachable into the saved one (same e-mail)", async () => {
    const db = fakeDb();
    install(runtime(db, "u1"));
    let { api } = await boot();
    await register(api);
    await settle();
    const original = cloudState(db, "u1")!.accounts[0].id;

    // A visit where the viewer gave no account store: a second "Ana" was created here.
    const storage = new FakeStorage();
    install(runtime(fakeDb(), "u1", { withDb: false }), storage);
    ({ api } = await boot());
    await register(api);
    await api.handleRequest("/api/strategies", { method: "POST", json: { name: "Pullback", description: "" } });
    await settle();

    install(runtime(db, "u1"), storage);
    const { store } = await boot();
    await settle();
    const saved = cloudState(db, "u1")!;
    expect(saved.accounts.map((a) => a.id)).toEqual([original]);
    expect(saved.strategies.filter((x) => x.name === "Pullback").map((x) => x.accountId)).toEqual([original]);
    expect(store.getState().session).toBe(original);
  });

  it("restores the account from this browser when the store reports nothing saved", async () => {
    const db = fakeDb();
    const storage = new FakeStorage();
    install(runtime(db, "u1"), storage);
    const { api } = await boot();
    await register(api);
    await settle();

    db.docs.clear(); // the store answers "empty" by mistake
    install(runtime(db, "u1"), storage);
    const { store } = await boot();
    await settle();
    expect(store.getState().accounts).toHaveLength(1);
    expect(cloudState(db, "u1")?.accounts).toHaveLength(1);
  });

  it("never shows or merges another Claude account's copy from a shared browser", async () => {
    const storage = new FakeStorage();
    install(runtime(fakeDb(), "u1"), storage);
    const { api } = await boot();
    await register(api);
    await settle();

    const other = fakeDb();
    install(runtime(other, "u2"), storage);
    const { store } = await boot();
    await settle();
    expect(store.getState().accounts).toHaveLength(0);
    expect(cloudState(other, "u2")).toBeNull();
  });

  it("keeps a new account when the page is closed right after signing up", async () => {
    const db = fakeDb();
    const storage = new FakeStorage();
    const first = runtime(db, "u1");
    install(first, storage);
    const { api } = await boot();
    await register(api);
    first.close(); // closed before the account store got the save
    await settle();
    expect(cloudState(db, "u1")).toBeNull();

    install(runtime(db, "u1"), storage);
    const { api: again } = await boot();
    await expect(again.handleRequest("/api/auth/me")).resolves.toMatchObject({ user: { name: "Ana" } });
    await settle();
    expect(cloudState(db, "u1")?.accounts).toHaveLength(1);
  });

  it("does not bring back what was deleted just before closing", async () => {
    const db = fakeDb();
    const storage = new FakeStorage();
    let rt = runtime(db, "u1");
    install(rt, storage);
    let { api } = await boot();
    await register(api);
    const { strategy } = (await api.handleRequest("/api/strategies", { method: "POST", json: { name: "Rompimento", description: "" } })) as { strategy: { id: string } };
    await settle();
    expect(cloudState(db, "u1")?.strategies).toHaveLength(1);

    rt = runtime(db, "u1");
    install(rt, storage);
    ({ api } = await boot());
    await api.handleRequest(`/api/strategies/${strategy.id}`, { method: "DELETE" });
    rt.close();
    await settle();
    expect(cloudState(db, "u1")?.strategies).toHaveLength(1);

    install(runtime(db, "u1"), storage);
    const { store } = await boot();
    await settle();
    expect(store.getState().strategies).toHaveLength(0);
    expect(cloudState(db, "u1")?.strategies).toHaveLength(0);
  });

  it("keeps the account in the browser when opened as a file", async () => {
    const storage = new FakeStorage();
    install(undefined, storage);
    let { api } = await boot();
    await register(api);
    // Already in this browser before the regular save runs (closing right away is safe).
    expect(JSON.parse(localWrapper({ localStorage: storage } as Win)!.state).accounts).toHaveLength(1);
    await settle();

    install(undefined, storage);
    ({ api } = await boot());
    await expect(api.handleRequest("/api/auth/me")).resolves.toMatchObject({ user: { name: "Ana" } });
  });
});

describe("demo session length", () => {
  async function signedInSince(remember: boolean, idleMs: number) {
    const storage = new FakeStorage();
    install(undefined, storage);
    let { api, store } = await boot();
    await register(api);
    await api.handleRequest("/api/auth/logout", { method: "POST" });
    await api.handleRequest("/api/auth/login", { method: "POST", json: { email: "ana@exemplo.com", password: PASSWORD, remember } });
    store.getState().sessionLastSeenAt = new Date(Date.now() - idleMs).toISOString();
    await settle();
    // Simulate the saved state being read on a later visit.
    store.mutate(() => undefined);
    await settle();
    install(undefined, storage);
    ({ api, store } = await boot());
    return api.handleRequest("/api/auth/me");
  }

  it("stays signed in for days with 'manter conectado'", async () => {
    await expect(signedInSince(true, 5 * 86_400_000)).resolves.toMatchObject({ user: { name: "Ana" } });
  });

  it("ends after 30 days without use", async () => {
    await expect(signedInSince(true, 31 * 86_400_000)).rejects.toMatchObject({ status: 401 });
  });

  it("ends after the idle limit when 'manter conectado' is off", async () => {
    await expect(signedInSince(false, 3 * 3_600_000)).rejects.toMatchObject({ status: 401 });
  });
});
