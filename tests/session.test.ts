/** "Manter conectado": persistent sessions outlive the 2-hour idle limit, normal ones do not. */
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, { value: string; expires?: Date }>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, opts: { expires?: Date }) => void jar.set(name, { value, expires: opts?.expires }),
    delete: (name: string) => void jar.delete(name),
  }),
}));

const { createSession, getCurrentUser, listSessions, SESSION_COOKIE } = await import("@/server/auth/session");
const { getDb } = await import("@/server/db/client");
const { sessions } = await import("@/server/db/schema");
const { registerUser } = await import("@/server/repositories/users");
const { loginSchema } = await import("@/lib/validation/schemas");

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
let userId: string;

beforeAll(async () => {
  const db = await getDb();
  userId = (await registerUser(db, { name: "Carla", email: "carla@test.dev", password: "SenhaForte123", timezone: "UTC" })).id;
});

beforeEach(() => jar.clear());

async function signIn(persistent: boolean) {
  await createSession(userId, "Vitest", "127.0.0.1", persistent);
  return jar.get(SESSION_COOKIE)!;
}

async function idleFor(ms: number) {
  const db = await getDb();
  const me = await getCurrentUser();
  await db
    .update(sessions)
    .set({ lastSeenAt: new Date(Date.now() - ms) })
    .where(eq(sessions.id, me!.sessionId));
}

describe("sessions", () => {
  it("defaults the login form's 'manter conectado' to on", () => {
    expect(loginSchema.parse({ email: "a@b.dev", password: "x" }).remember).toBe(true);
    expect(loginSchema.parse({ email: "a@b.dev", password: "x", remember: false }).remember).toBe(false);
  });

  it("keeps a 'manter conectado' session for 30 days, across idle hours", async () => {
    const cookie = await signIn(true);
    expect(cookie.expires!.getTime() - Date.now()).toBeGreaterThan(29 * DAY);
    await idleFor(3 * DAY);
    const me = await getCurrentUser();
    expect(me?.email).toBe("carla@test.dev");
    const list = await listSessions(userId, me!.sessionId);
    expect(list.find((s) => s.current)).toMatchObject({ persistent: true });
  });

  it("survives another sign-in's cleanup while idle", async () => {
    const kept = await signIn(true);
    await idleFor(5 * HOUR);
    await signIn(false); // cleanup of idle sessions runs here
    jar.set(SESSION_COOKIE, kept);
    expect(await getCurrentUser()).not.toBeNull();
  });

  it("ends a persistent session after 30 days unused", async () => {
    await signIn(true);
    await idleFor(31 * DAY);
    expect(await getCurrentUser()).toBeNull();
  });

  it("ends a normal session after the 2-hour idle limit", async () => {
    const cookie = await signIn(false);
    expect(cookie.expires).toBeUndefined(); // ends when the browser closes
    await idleFor(HOUR);
    expect(await getCurrentUser()).not.toBeNull();
    await idleFor(3 * HOUR);
    expect(await getCurrentUser()).toBeNull();
  });
});
