import { defineConfig } from "@playwright/test";

// Runs the real web client against the real local homeserver (no mocks).
// Prereqs: docker compose up, npm run users, npm run web:build -w @povistka/app.
export default defineConfig({
  testDir: "./e2e",
  timeout: 240_000,
  expect: { timeout: 30_000 },
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:8090", viewport: { width: 420, height: 860 }, trace: "off" },
  webServer: {
    command: "node scripts/serve-web.js 8090",
    url: "http://localhost:8090",
    reuseExistingServer: true,
  },
});
