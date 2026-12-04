/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

const users = JSON.parse(readFileSync(join(__dirname, "../../server/data/test-users.json"), "utf8")) as Record<
  "olena" | "taras" | "stranger",
  { username: string; password: string; userId: string }
>;
const stamp = Date.now().toString(36);
const shots = (name: string) => join(__dirname, "../test-results", `${name}.png`);

// 1x1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

async function signIn(browser: Browser, who: keyof typeof users): Promise<Page> {
  // Separate browser contexts = separate clients with their own storage and keys.
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/");
  await page.getByTestId("login-username").fill(users[who].username);
  await page.getByTestId("login-password").fill(users[who].password);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("tab-inbox")).toBeVisible({ timeout: 60_000 });
  return page;
}

/** A message bubble (screens below in the stack stay mounted, so scope by testID). */
const msg = (page: Page, text: string) => page.getByTestId(`msg-${text.slice(0, 40)}`).last();

async function send(page: Page, text: string) {
  await page.getByTestId("composer").fill(text);
  await page.getByTestId("send").click();
}

test("two accounts: DM, photo, reply, reaction, private group, channel, restart, stranger", async ({ browser }) => {
  const olena = await signIn(browser, "olena");
  const taras = await signIn(browser, "taras");

  // --- find each other by @nick and talk (E2EE)
  await olena.getByTestId("tab-search").click();
  await olena.getByTestId("search-input").fill("@taras");
  await olena.getByTestId("write-@taras").click();
  await expect(olena.getByText("Наскрізне шифрування")).toBeVisible();
  const hello = `Привіт, Тарасе ${stamp}`;
  await send(olena, hello);

  await taras.getByTestId("chat-row-Олена Тестова").click();
  await expect(msg(taras, hello)).toBeVisible();

  // --- photo, encrypted on Olena's device, decrypted on Taras's
  const chooser = olena.waitForEvent("filechooser");
  await olena.getByTestId("attach").click();
  await (await chooser).setFiles({ name: "photo.png", mimeType: "image/png", buffer: PNG });
  const img = taras.getByTestId("chat-image").last();
  await expect(img).toBeVisible();
  await expect
    .poll(async () => taras.locator("img").evaluateAll((els) => els.some((e) => (e as HTMLImageElement).src.startsWith("blob:") && (e as HTMLImageElement).naturalWidth > 0)))
    .toBe(true);

  // --- reply + reaction
  await msg(taras, hello).click();
  await taras.getByTestId("action-reply").click();
  const answer = `Привіт, Олено ${stamp}`;
  await send(taras, answer);
  await expect(msg(olena, answer)).toBeVisible();
  await expect(msg(olena, answer).getByText(hello)).toBeVisible(); // quote

  await msg(taras, hello).click();
  await taras.getByTestId("react-👍").click();
  await expect(olena.getByTestId(`reactions-${hello.slice(0, 40)}`).last().getByTestId("reaction-👍-1")).toBeVisible();
  await olena.screenshot({ path: shots("01-olena-dm") });

  // --- private group via invite link + join request
  await olena.goto("/");
  await olena.getByTestId("tab-communities").click();
  await olena.getByTestId("new-group").click();
  const groupName = `Сусіди ${stamp}`;
  await olena.getByTestId("group-name").fill(groupName);
  await olena.getByTestId("group-create").click();
  const link = (await olena.getByTestId("invite-link").textContent())!.trim();
  expect(link).toMatch(/^povistka:join\//);

  await taras.goto("/");
  await taras.getByTestId("tab-search").click();
  await taras.getByTestId("search-input").fill(link);
  await taras.getByTestId("request-join").click();
  await expect(taras.getByText("Заявку надіслано")).toBeVisible();

  await olena.getByTestId("approve-@taras").click();
  await taras.getByTestId("tab-communities").click();
  await taras.getByTestId(`chat-row-${groupName}`).click();

  await olena.goto("/");
  await olena.getByTestId("tab-communities").click();
  await olena.getByTestId(`chat-row-${groupName}`).click();
  // Megolm keys go to members the sender's device knows about: wait until Olena sees Taras joined.
  await expect(olena.getByText("2 учасники").last()).toBeVisible();
  const groupMsg = `Збори в суботу ${stamp}`;
  await send(olena, groupMsg);
  await expect(msg(taras, groupMsg)).toBeVisible();

  await olena.getByTestId("tab-announcements").click();
  const notice = `Вода буде відключена ${stamp}`;
  await send(olena, notice);
  await taras.getByTestId("tab-announcements").click();
  await expect(msg(taras, notice)).toBeVisible();
  await taras.screenshot({ path: shots("02-taras-group-announcements") });

  // --- public channel
  await olena.goto("/");
  await olena.getByTestId("tab-communities").click();
  await olena.getByTestId("new-channel").click();
  const channelName = `Новини двору ${stamp}`;
  await olena.getByTestId("channel-name").fill(channelName);
  await olena.getByTestId("channel-create").click();
  const post = `Перший пост ${stamp}`;
  await send(olena, post);
  await expect(msg(olena, post)).toBeVisible();

  await taras.goto("/");
  await taras.getByTestId("tab-search").click();
  await taras.getByTestId("search-input").fill(stamp);
  await taras.getByTestId(`subscribe-${channelName}`).click();
  await expect(msg(taras, post)).toBeVisible();
  await expect(taras.getByText("Публікують лише адміністратори")).toBeVisible();
  await taras.screenshot({ path: shots("03-taras-channel") });

  // --- restart the client: history restores and still decrypts
  // Full page reload = cold start: session from storage, keys from IndexedDB.
  await taras.reload();
  await expect(msg(taras, post)).toBeVisible({ timeout: 60_000 }); // deep link survives too
  await taras.goto("/");
  await expect(taras.getByTestId("tab-inbox")).toBeVisible({ timeout: 60_000 });
  await taras.getByTestId("chat-row-Олена Тестова").click();
  await expect(msg(taras, hello)).toBeVisible();
  await expect(msg(taras, answer)).toBeVisible();

  // --- stranger: can't find or enter the private group
  const stranger = await signIn(browser, "stranger");
  await stranger.getByTestId("tab-search").click();
  await stranger.getByTestId("search-input").fill(groupName);
  await expect(stranger.getByText("Нічого не знайдено")).toBeVisible();
  await stranger.getByTestId("search-input").fill(link);
  await stranger.getByTestId("request-join").click();
  await stranger.getByTestId("tab-communities").click();
  await expect(stranger.getByTestId(`chat-row-${groupName}`)).toHaveCount(0);
  await stranger.screenshot({ path: shots("04-stranger") });
});

test("access recovery: a new browser reads old E2EE history only after entering the recovery key", async ({ browser }) => {
  const taras = await signIn(browser, "taras");
  const olena = await signIn(browser, "olena");
  await taras.getByTestId("open-profile").click();
  await taras.getByTestId("recovery-password").or(taras.getByTestId("recovery-input")).first().waitFor();
  if (await taras.getByTestId("recovery-input").isVisible()) await taras.getByText("Створити новий ключ").click();
  await taras.getByTestId("recovery-password").fill(users.taras.password);
  await taras.getByTestId("recovery-create").click();
  const key = (await taras.getByTestId("recovery-key").textContent())!.trim();
  expect(key.split(" ").length).toBeGreaterThan(8);

  const secret = `Секрет для відновлення ${stamp}`;
  await olena.getByTestId("tab-search").click();
  await olena.getByTestId("search-input").fill("@taras");
  await olena.getByTestId("write-@taras").click();
  await send(olena, secret);
  await taras.goto("/");
  await taras.getByTestId("chat-row-Олена Тестова").click();
  await expect(msg(taras, secret)).toBeVisible();
  await taras.waitForTimeout(3000); // let the key backup upload

  const newPhone = await signIn(browser, "taras");
  await newPhone.getByTestId("chat-row-Олена Тестова").click();
  await expect(newPhone.getByText("Немає ключа для розшифрування на цьому пристрої").last()).toBeVisible();
  await expect(msg(newPhone, secret)).toHaveCount(0);
  await newPhone.goto("/profile");
  await newPhone.getByTestId("recovery-input").fill(key);
  await newPhone.getByTestId("recovery-restore").click();
  await expect(newPhone.getByText(/Відновлено ключів: [1-9]/)).toBeVisible();
  await newPhone.goto("/");
  await newPhone.getByTestId("chat-row-Олена Тестова").click();
  await expect(msg(newPhone, secret)).toBeVisible();
});

test("dark theme and English", async ({ browser }) => {
  const page = await signIn(browser, "olena");
  await page.getByTestId("open-profile").click();
  await page.getByText("Темна").click();
  await page.getByText("English").click();
  await expect(page.getByText("Active devices")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("Inbox")).toBeVisible();
  await expect(page.getByTestId("chat-row-Тарас Тестовий")).toBeVisible();
  await page.screenshot({ path: shots("05-dark-en") });
});

test("stage 1: forward, pin, archive, on-device search", async ({ browser }) => {
  const olena = await signIn(browser, "olena");
  const taras = await signIn(browser, "taras");
  const s = `${stamp}-s1`;

  // a fresh group with Taras to forward into
  await olena.getByTestId("tab-communities").click();
  await olena.getByTestId("new-group").click();
  const groupName = `Форвард ${s}`;
  await olena.getByTestId("group-name").fill(groupName);
  await olena.getByTestId("group-create").click();
  await olena.getByTestId("invite-link").waitFor();

  await olena.goto("/");
  await olena.getByTestId("tab-search").click();
  await olena.getByTestId("search-input").fill("@taras");
  await olena.getByTestId("write-@taras").click();
  const text = `Паляниця для пересилання ${s}`;
  await send(olena, text);
  await expect(msg(olena, text)).toBeVisible();
  await expect(msg(olena, text)).not.toContainText("надсилається");

  // pin in the DM
  await msg(olena, text).click();
  await olena.getByTestId("action-pin").click();
  await expect(olena.getByTestId("pinned-banner")).toContainText(text);

  // forward to the group
  await msg(olena, text).click();
  await olena.getByTestId("action-forward").click();
  await olena.getByTestId(`forward-to-${groupName}`).click();
  await expect(msg(olena, text)).toBeVisible();
  await expect(msg(olena, text)).toContainText("Переслано");

  // Taras: on-device search finds the DM message
  await taras.getByTestId("chat-row-Олена Тестова").waitFor();
  await taras.getByTestId("tab-search").click();
  await taras.getByTestId("search-input").fill(`Паляниця для пересилання ${s}`);
  await expect(taras.getByTestId(`found-${text.slice(0, 30)}`).first()).toBeVisible();

  // Olena archives the DM: it leaves Inbox and shows up under Archive
  await olena.goto("/");
  await olena.getByTestId("chat-row-Тарас Тестовий").click();
  await olena.getByTestId("open-info").click();
  await olena.getByTestId("toggle-archive").click();
  await olena.goto("/");
  await expect(olena.getByTestId("chat-row-Тарас Тестовий")).toHaveCount(0);
  await olena.getByTestId("toggle-archive-view").click();
  await olena.getByTestId("chat-row-Тарас Тестовий").click();
  await olena.getByTestId("open-info").click();
  await olena.getByTestId("toggle-archive").click(); // restore for other runs
  await olena.goto("/");
  await expect(olena.getByTestId("chat-row-Тарас Тестовий")).toBeVisible();
});
