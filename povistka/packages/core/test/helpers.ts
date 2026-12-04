import { readFileSync } from "node:fs";
import { join } from "node:path";
import { login, PovistkaClient, type Session } from "../src/index";

export const BASE = process.env.HOMESERVER_URL ?? "http://localhost:8008";

export interface TestUser { username: string; password: string; userId: string }

export function testUsers(): Record<"olena" | "taras" | "stranger", TestUser> {
  const file = join(__dirname, "../../../server/data/test-users.json");
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error(`No test users. Run: npm run server:up && npm run users  (${file})`);
  }
}

export async function connect(u: TestUser, session?: Session): Promise<PovistkaClient> {
  const s = session ?? (await login(BASE, u.username, u.password, "vitest"));
  const c = new PovistkaClient(s);
  await c.start({ cryptoDbPrefix: `t-${s.userId}-${s.deviceId}`, initialSyncLimit: 50 });
  return c;
}

export async function until<T>(fn: () => T | undefined | false | null | Promise<T | undefined | false | null>, what: string, ms = 20_000): Promise<T> {
  const end = Date.now() + ms;
  let last: unknown;
  while (Date.now() < end) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (e) {
      last = e;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`timed out waiting for: ${what}${last ? ` (last error: ${String(last)})` : ""}`);
}

export async function raw(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(BASE + path, { ...init, headers: { ...(init.headers ?? {}), authorization: `Bearer ${token}`, "content-type": "application/json" } });
}

// 1x1 PNG + a unique trailer so every run uploads distinct bytes.
export function pngBytes(): Uint8Array {
  const b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const base = Buffer.from(b64, "base64");
  return new Uint8Array(Buffer.concat([base, Buffer.from(`povistka-${Date.now()}-${Math.random()}`)]));
}

/** Logs the test device out so test runs don't pile up devices on the account. */
export async function disconnect(...clients: (PovistkaClient | undefined)[]): Promise<void> {
  await Promise.all(clients.map(async (c) => {
    if (!c) return;
    c.stop();
    await c.mx.logout().catch(() => undefined);
  }));
}
