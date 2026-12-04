/**
 * Access recovery: history of an E2EE chat is readable on a brand-new device
 * (e.g. a new phone) only with the recovery key. Real server, no mocks.
 */
import { afterAll, expect, it } from "vitest";
import { PovistkaClient } from "../src/index";
import { connect, disconnect, testUsers, until } from "./helpers";

const U = testUsers();
const clients: PovistkaClient[] = [];
afterAll(() => disconnect(...clients));

it("new device restores E2EE history with the recovery key, and not without it", async () => {
  const olena = await connect(U.olena);
  const taras = await connect(U.taras);
  clients.push(olena, taras);

  const recoveryKey = await olena.setupRecovery(U.olena.password);
  expect(recoveryKey.split(" ").length).toBeGreaterThan(8);
  expect(await olena.recoveryEnabled()).toBe(true);

  const dm = await olena.openDirect(U.taras.userId);
  const m = await until(() => taras.chat(dm)?.membership, "taras sees dm");
  if (m === "invite") await taras.join(dm);
  const secret = `Тільки для нас ${Date.now()}`;
  const id = await olena.sendText(dm, secret);
  await until(() => taras.messages(dm).find((x) => x.id === id && x.kind === "text"), "taras decrypts");

  // New device without the key: the message stays unreadable.
  const phone = await connect(U.olena);
  clients.push(phone);
  await until(() => phone.messages(dm).find((x) => x.id === id), "new device sees the event");
  expect(phone.messages(dm).find((x) => x.id === id)?.kind).toBe("undecryptable");

  // With the recovery key (backup upload is async: retry until the key is there).
  await until(
    async () => {
      await phone.restoreWithRecoveryKey(recoveryKey);
      return phone.messages(dm).find((x) => x.id === id && x.kind === "text");
    },
    "history decrypted after recovery",
    60_000,
  );
  expect(phone.messages(dm).find((x) => x.id === id)?.body).toBe(secret);
});
