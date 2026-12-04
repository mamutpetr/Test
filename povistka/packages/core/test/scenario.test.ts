/**
 * First-pass acceptance scenario against a REAL local homeserver (no mocks):
 *   two accounts find each other by @nick, exchange E2EE text + photo, reply,
 *   react, build a private group via invite link + join request, read a channel
 *   post, restart and recover history; a stranger is kept out.
 *
 * Requires: docker compose up (see README) and `npm run users`.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, parseInviteLink, PovistkaClient } from "../src/index.js";
import { BASE, connect, pngBytes, raw, testUsers, until } from "./helpers.js";

const U = testUsers();
let olena: PovistkaClient;
let taras: PovistkaClient;
let stranger: PovistkaClient;
const stamp = Date.now().toString(36);

beforeAll(async () => {
  [olena, taras, stranger] = await Promise.all([connect(U.olena), connect(U.taras), connect(U.stranger)]);
});

afterAll(() => {
  for (const c of [olena, taras, stranger]) c?.stop();
});

describe("1:1 chat", () => {
  let dm = "";
  let firstMsgId = "";
  let image: Uint8Array;

  it("finds the other account by @nick", async () => {
    const hits = await olena.searchUsers("@taras");
    expect(hits.map((h) => h.userId)).toContain(U.taras.userId);
  });

  it("opens an E2EE direct chat and the invitee joins", async () => {
    expect(olena.e2ee).toBe(true);
    dm = await olena.openDirect(U.taras.userId);
    // A DM from an earlier run may already exist: openDirect must reuse it.
    const m = await until(() => taras.chat(dm)?.membership, "taras sees the chat");
    if (m === "invite") await taras.join(dm);
    await until(() => olena.chat(dm)?.memberCount === 2, "both joined");
    expect(olena.chat(dm)?.encrypted).toBe(true);
    expect(taras.chat(dm)?.kind).toBe("direct");
  });

  it("delivers text decrypted on the device; the server only stores ciphertext", async () => {
    const text = `Привіт, Тарасе! ${stamp}`;
    firstMsgId = await olena.sendText(dm, text);
    const got = await until(() => taras.messages(dm).find((m) => m.id === firstMsgId && m.kind === "text"), "taras decrypts");
    expect(got.body).toBe(text);
    expect(got.encrypted).toBe(true);

    const res = await raw(taras.session.accessToken, `/_matrix/client/v3/rooms/${encodeURIComponent(dm)}/event/${encodeURIComponent(firstMsgId)}`);
    const ev = await res.json();
    expect(ev.type).toBe("m.room.encrypted");
    expect(JSON.stringify(ev)).not.toContain(stamp);
  });

  it("sends a photo encrypted on the device", async () => {
    image = pngBytes();
    const id = await olena.sendImage(dm, image, { mimetype: "image/png", name: "photo.png", w: 1, h: 1 });
    const msg = await until(() => taras.messages(dm).find((m) => m.id === id && m.kind === "image"), "taras gets photo");
    expect(msg.image?.file?.url).toMatch(/^mxc:\/\//);
    const bytes = await taras.downloadImage(msg.image!);
    expect(Buffer.from(bytes).equals(Buffer.from(image))).toBe(true);
  });

  it("the stranger who learns the media URL only gets ciphertext", async () => {
    const msg = taras.messages(dm).find((m) => m.kind === "image")!;
    const cipher = new Uint8Array(await stranger.fetchMedia(msg.image!.file!.url));
    expect(Buffer.from(cipher).equals(Buffer.from(image))).toBe(false);
    expect(Buffer.from(cipher).includes(Buffer.from("povistka-"))).toBe(false);
  });

  it("replies and reacts", async () => {
    const replyId = await taras.sendText(dm, "Привіт, Олено!", firstMsgId);
    const reply = await until(() => olena.messages(dm).find((m) => m.id === replyId && m.kind === "text"), "olena sees reply");
    expect(reply.replyTo?.id).toBe(firstMsgId);
    expect(reply.body).toBe("Привіт, Олено!");

    await taras.react(dm, firstMsgId, "👍");
    const reacted = await until(
      () => olena.messages(dm).find((m) => m.id === firstMsgId && m.reactions.some((r) => r.key === "👍")),
      "olena sees reaction",
    );
    expect(reacted.reactions.find((r) => r.key === "👍")?.count).toBe(1);
  });

  it("edits and deletes", async () => {
    const id = await olena.sendText(dm, "помилка");
    await until(() => taras.messages(dm).find((m) => m.id === id), "taras sees msg");
    await olena.edit(dm, id, "виправлено");
    await until(() => taras.messages(dm).find((m) => m.id === id && m.body === "виправлено" && m.edited), "edit visible");
    await olena.remove(dm, id);
    await until(() => !taras.messages(dm).some((m) => m.id === id), "deleted");
  });

  it("stranger cannot read the DM", async () => {
    const res = await raw(stranger.session.accessToken, `/_matrix/client/v3/rooms/${encodeURIComponent(dm)}/messages?dir=b&limit=5`);
    expect(res.status).toBe(403);
  });

  it("history and decryption survive a client restart", async () => {
    const session = taras.session;
    taras.stop();
    taras = await connect(U.taras, session);
    const restored = await until(
      () => taras.messages(dm).find((m) => m.id === firstMsgId && m.kind === "text"),
      "history after restart",
    );
    expect(restored.body).toContain(stamp);
  });
});

describe("private group via invite link", () => {
  let group = "";

  it("creates an encrypted knock-only group and shares a link", async () => {
    group = await olena.createGroup(`Сусіди ${stamp}`);
    await until(() => olena.chat(group)?.encrypted, "group synced with encryption");
    expect(olena.chat(group)?.isPublic).toBe(false);
    expect(parseInviteLink(olena.inviteLink(group))).toBe(group);
  });

  it("stranger cannot join without approval and cannot read", async () => {
    const join = await raw(stranger.session.accessToken, `/_matrix/client/v3/join/${encodeURIComponent(group)}`, { method: "POST", body: "{}" });
    expect(join.status).toBe(403);
    const read = await raw(stranger.session.accessToken, `/_matrix/client/v3/rooms/${encodeURIComponent(group)}/messages?dir=b&limit=5`);
    expect(read.status).toBe(403);
    const state = await raw(stranger.session.accessToken, `/_matrix/client/v3/rooms/${encodeURIComponent(group)}/state`);
    expect(state.status).toBe(403);
    const pub = await stranger.searchPublic(stamp);
    expect(pub.map((r) => r.roomId)).not.toContain(group);
  });

  it("member cannot invite others (server-enforced roles)", async () => {
    // taras is not even a member yet: inviting must fail on the server.
    const res = await raw(taras.session.accessToken, `/_matrix/client/v3/rooms/${encodeURIComponent(group)}/invite`, {
      method: "POST",
      body: JSON.stringify({ user_id: U.stranger.userId }),
    });
    expect(res.status).toBe(403);
  });

  it("join request → admin approves → member reads E2EE messages", async () => {
    const link = olena.inviteLink(group);
    await taras.requestToJoin(parseInviteLink(link)!, "Я з п'ятого поверху");
    const req = await until(() => olena.joinRequests(group).find((r) => r.userId === U.taras.userId), "olena sees request");
    expect(req.reason).toContain("поверху");
    await olena.approve(group, U.taras.userId);
    await until(() => taras.chat(group)?.membership === "join", "taras auto-joins after approval");
    await until(() => olena.chat(group)?.memberCount === 2, "olena sees 2 members");

    const id = await olena.sendText(group, `Збори в суботу ${stamp}`);
    const msg = await until(() => taras.messages(group).find((m) => m.id === id && m.kind === "text"), "taras decrypts group msg");
    expect(msg.body).toContain("Збори");
  });

  it("announcements: admin posts land in the announcements tab; member's do not", async () => {
    const a = await olena.sendAnnouncement(group, "Важливо: вода буде відключена");
    await until(() => taras.messages(group).find((m) => m.id === a && m.kind === "announcement"), "taras sees announcement");
    // taras (PL 0) tries to forge an announcement. In an E2EE room the server
    // can't see the type, so the client must refuse to treat it as one.
    const forged = await taras.sendAnnouncement(group, "Фейкове оголошення");
    const m = await until(() => olena.messages(group).find((x) => x.id === forged && x.kind !== "undecryptable"), "olena sees forged");
    expect(m.kind).toBe("text");
  });
});

describe("public channel", () => {
  let channel = "";
  let postId = "";

  it("admin creates a public, unencrypted channel and posts", async () => {
    channel = await olena.createChannel(`Новини двору ${stamp}`, "Публічний канал");
    await until(() => olena.chat(channel)?.isPublic, "channel synced");
    expect(olena.chat(channel)?.encrypted).toBe(false);
    postId = await olena.sendText(channel, `Перший пост ${stamp}`);
  });

  it("another account finds it, subscribes and reads the post", async () => {
    const hits = await until(async () => (await taras.searchPublic(stamp)).find((r) => r.roomId === channel), "directory");
    expect(hits.name).toContain("Новини");
    await taras.join(channel);
    const post = await until(() => taras.messages(channel).find((m) => m.id === postId), "post visible");
    expect(post.kind).toBe("announcement");
    expect(post.body).toContain("Перший пост");
  });

  it("subscribers cannot post (server-enforced)", async () => {
    await expect(taras.sendText(channel, "spam")).rejects.toThrow();
  });
});

describe("sessions", () => {
  it("revoking a device kills its token on the server", async () => {
    const extra = await login(BASE, U.stranger.username, U.stranger.password, "to-revoke");
    const before = await raw(extra.accessToken, "/_matrix/client/v3/account/whoami");
    expect(before.status).toBe(200);
    expect((await stranger.devices()).some((d) => d.deviceId === extra.deviceId)).toBe(true);
    await stranger.revokeDevice(extra.deviceId, U.stranger.password);
    const after = await raw(extra.accessToken, "/_matrix/client/v3/account/whoami");
    expect(after.status).toBe(401);
  });

  it("no open registration on the closed server", async () => {
    const res = await fetch(`${BASE}/_matrix/client/v3/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: `x${stamp}`, password: "whatever-long-password" }),
    });
    expect(res.status).toBe(403);
  });

  it("federation endpoints are not exposed", async () => {
    const res = await fetch(`${BASE}/_matrix/federation/v1/version`);
    expect(res.status).toBe(404);
  });
});
