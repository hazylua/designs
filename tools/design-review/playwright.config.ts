import { defineConfig } from "@playwright/test";

// Against the production build, as it runs on a reader's machine. Rounds draw candidates by running the system's
// check, so a step can take seconds. Starting a session checks both candidates of every round first, a few seconds
// each on a CI runner, so a plan of several rounds took past 30s there once the system grew; a step may take a
// minute. CHROMIUM_PATH runs an installed Chromium instead of Playwright's own download.
const chromium = process.env["CHROMIUM_PATH"];
export default defineConfig({
  testDir: "e2e",
  timeout: 180_000,
  expect: { timeout: 60_000 },
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://127.0.0.1:5311", ...(chromium ? { launchOptions: { executablePath: chromium } } : {}) },
  webServer: {
    command: "pnpm build && node dist/server/entry.mjs",
    url: "http://127.0.0.1:5311/",
    reuseExistingServer: false,
    timeout: 120_000,
    // Stand-in agents instead of the reader's own agents.json: the tests run no real agent.
    env: { DESIGN_REVIEW_AGENTS: "e2e/agents.json" },
  },
});
