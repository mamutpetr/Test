#!/usr/bin/env node
// Creates throwaway test accounts on the LOCAL closed homeserver via the
// shared-secret admin registration API. No real people, no phone numbers.
// Credentials are written to server/data/test-users.json (gitignored).
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env"), "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const base = process.env.HOMESERVER_URL ?? `http://localhost:${env.POVISTKA_PORT || 8008}`;
const secret = env.REGISTRATION_SHARED_SECRET;
if (!secret) throw new Error("REGISTRATION_SHARED_SECRET missing — run scripts/setup.sh");

const outFile = join(root, "server/data/test-users.json");
const existing = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : {};

const wanted = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["olena", "taras", "stranger"];
const names = { olena: "Олена Тестова", taras: "Тарас Тестовий", stranger: "Сторонній Тест" };

async function register(username) {
  const password = existing[username]?.password ?? `pv-${randomBytes(9).toString("base64url")}`;
  const nonceRes = await fetch(`${base}/_synapse/admin/v1/register`);
  if (!nonceRes.ok) throw new Error(`nonce: ${nonceRes.status}`);
  const { nonce } = await nonceRes.json();
  const mac = createHmac("sha1", secret)
    .update(`${nonce}\0${username}\0${password}\0notadmin`)
    .digest("hex");
  const res = await fetch(`${base}/_synapse/admin/v1/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ nonce, username, password, mac, admin: false, displayname: names[username] ?? username }),
  });
  const body = await res.json();
  if (res.ok) return { username, password, userId: body.user_id, created: true };
  if (body.errcode === "M_USER_IN_USE") {
    if (!existing[username]) throw new Error(`${username} exists but its password is unknown; reset server/data to start clean`);
    return { ...existing[username], created: false };
  }
  throw new Error(`${username}: ${res.status} ${JSON.stringify(body)}`);
}

const out = { ...existing };
for (const u of wanted) {
  const r = await register(u);
  out[u] = { username: r.username, password: r.password, userId: r.userId };
  console.log(`${r.created ? "created" : "exists "}  @${u}  password: ${r.password}`);
}
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(out, null, 2), { mode: 0o600 });
console.log(`saved -> ${outFile}`);
