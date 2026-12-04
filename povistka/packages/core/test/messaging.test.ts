/** Stage 1 messaging features against the real server: forward, pin, archive, on-device search. */
import { afterAll, beforeAll, expect, it } from "vitest";
import { PovistkaClient } from "../src/index";
import { connect, disconnect, pngBytes, raw, testUsers, until } from "./helpers";

const U = testUsers();
let olena: PovistkaClient;
let taras: PovistkaClient;
let dm = "";
let group = "";
const stamp = `s${Date.now().toString(36)}`;

beforeAll(async () => {
  [olena, taras] = await Promise.all([connect(U.olena), connect(U.taras)]);
  dm = await olena.openDirect(U.taras.userId);
  if ((await until(() => taras.chat(dm)?.membership, "dm")) === "invite") await taras.join(dm);
  group = await olena.createGroup(`Пересилання ${stamp}`, [U.taras.userId]);
  await until(() => taras.chat(group)?.membership === "invite", "group invite");
  await taras.join(group);
  await until(() => olena.chat(group)?.memberCount === 2, "group joined");
});
afterAll(() => disconnect(olena, taras));

it("forwards text and an E2EE photo between private chats", async () => {
  const text = `Переслати це ${stamp}`;
  const id = await olena.sendText(dm, text);
  await until(() => olena.messages(dm).find((m) => m.id === id && !m.pending), "sent");
  const fwd = await olena.forward(dm, id, group);
  const got = await until(() => taras.messages(group).find((m) => m.id === fwd && m.kind === "text"), "forwarded text");
  expect(got.body).toBe(text);
  expect(got.forwarded).toBe(true);

  const bytes = pngBytes();
  const img = await olena.sendImage(dm, bytes, { mimetype: "image/png", name: "a.png" });
  await until(() => olena.messages(dm).find((m) => m.id === img && m.kind === "image"), "image local");
  const fwdImg = await olena.forward(dm, img, group);
  const m = await until(() => taras.messages(group).find((x) => x.id === fwdImg && x.kind === "image"), "forwarded image");
  expect(Buffer.from(await taras.downloadImage(m.image!)).equals(Buffer.from(bytes))).toBe(true);
});

it("refuses to forward an E2EE photo into a public channel", async () => {
  const channel = await olena.createChannel(`Канал ${stamp}`);
  await until(() => olena.chat(channel)?.isPublic, "channel");
  const img = olena.messages(dm).find((m) => m.kind === "image")!;
  await expect(olena.forward(dm, img.id, channel)).rejects.toThrow(/public/);
});

it("pins a message; a group member without rights can't pin (server-enforced)", async () => {
  const id = await olena.sendText(group, `Правила ${stamp}`);
  await olena.setPinned(group, id, true);
  await until(() => taras.chat(group)?.pinned.includes(id), "taras sees pin");
  const res = await raw(taras.session.accessToken, `/_matrix/client/v3/rooms/${encodeURIComponent(group)}/state/m.room.pinned_events/`, {
    method: "PUT",
    body: JSON.stringify({ pinned: [] }),
  });
  expect(res.status).toBe(403);
  await olena.setPinned(group, id, false);
  await until(() => olena.chat(group)?.pinned.length === 0, "unpinned");
});

it("archives a chat (synced to the account) and restores it", async () => {
  await taras.setArchived(group, true);
  await until(() => taras.chats({ archived: true }).some((c) => c.id === group), "archived");
  expect(taras.chats().some((c) => c.id === group)).toBe(false);
  await taras.setArchived(group, false);
  await until(() => taras.chats().some((c) => c.id === group), "unarchived");
});

it("searches decrypted history on the device", async () => {
  const id = await olena.sendText(dm, `Ключове слово паляниця ${stamp}`);
  await until(() => taras.messages(dm).find((m) => m.id === id && m.kind === "text"), "delivered");
  const hits = taras.searchMessages(`паляниця ${stamp}`);
  expect(hits.map((h) => h.message.id)).toContain(id);
  // The server can't find it: E2EE text never reaches its search index.
  const res = await raw(taras.session.accessToken, "/_matrix/client/v3/search", {
    method: "POST",
    body: JSON.stringify({ search_categories: { room_events: { search_term: `паляниця` } } }),
  });
  const body = await res.json();
  const serverIds = (body.search_categories?.room_events?.results ?? []).map((r: { result: { event_id: string } }) => r.result.event_id);
  expect(serverIds).not.toContain(id);
});
