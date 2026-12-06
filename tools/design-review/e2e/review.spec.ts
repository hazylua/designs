import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type APIRequestContext } from "@playwright/test";

// Sessions a test starts are written to history/ like any other; each test removes the ones it made.
const historyDir = join(import.meta.dirname, "..", "history");
const sessions = (): Set<string> => new Set(readdirSync(historyDir, { withFileTypes: true }).flatMap((f) => (f.isFile() ? [f.name] : [])));
let before = new Set<string>();
test.beforeEach(() => {
  mkdirSync(historyDir, { recursive: true });
  before = sessions();
});
test.afterEach(() => {
  for (const f of sessions()) if (!before.has(f)) rmSync(join(historyDir, f));
});

test("the components bring no styles of their own: without the Self adapter the browser's defaults show", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ask for a pair" })).toBeVisible();
  await page.evaluate(() => {
    for (const s of document.querySelectorAll('style, link[rel="stylesheet"]')) s.remove();
  });
  expect(await page.evaluate(() => getComputedStyle(document.body).margin)).toBe("8px");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("h1") as Element).fontSize)).toBe("32px");
});

test("a session starts from a pair, draws both candidates, takes a pick and can be dropped", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Pair", { exact: true }).selectOption("control-corners.json");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/\/sessions\//);
  await expect(page.getByRole("heading", { name: /Round 1:/ })).toBeVisible();
  for (const side of ["a", "b"]) await expect(page.locator(`[data-side=${side}]`)).toHaveAttribute("data-check", "passed");
  await expect(page.getByTitle("Candidate A, drawn")).toBeVisible();
  await page.getByRole("button", { name: "Pick A" }).click();
  await expect(page.getByRole("cell", { name: "picked A" })).toBeVisible();
  await page.getByRole("button", { name: "Drop the session" }).click();
  await expect(page.getByRole("heading", { name: "Dropped" })).toBeVisible();
});

test("rejecting both needs a reason", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Pair", { exact: true }).selectOption("control-corners.json");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Reject both" }).click();
  await expect(page.getByRole("alert")).toContainText("say why both are rejected");
});

test("a tweak is tried and drawn again, and can be put back", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Pair", { exact: true }).selectOption("control-corners.json");
  await page.getByRole("button", { name: "Start" }).click();
  const a = page.locator("[data-side=a]");
  await expect(a).toHaveAttribute("data-check", "passed");
  const field = a.getByLabel("tokens.json#size-radius-ctl › value");
  await field.fill("4");
  await expect(a.getByText("was 2")).toBeVisible();
  await a.getByRole("button", { name: /Put back/ }).click();
  await expect(a.getByText("was 2")).toHaveCount(0);
  await expect(field).toHaveValue("2");
});

test("with the lock on, scrolling one candidate's values scrolls the other's, and with it off they move alone", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Pair", { exact: true }).selectOption("alert-screen.json");
  await page.getByRole("button", { name: "Start" }).click();
  for (const side of ["a", "b"]) await expect(page.locator(`[data-side=${side}]`)).toHaveAttribute("data-check", "passed");
  await expect(page.getByLabel("Lock scrolling")).toBeChecked();
  const a = page.locator("[data-side=a] .scroll");
  const b = page.locator("[data-side=b] .scroll");
  await a.evaluate((el) => el.scrollTo(0, 200));
  await expect.poll(() => b.evaluate((el) => el.scrollTop)).toBe(200);
  await page.getByLabel("Lock scrolling").uncheck();
  await a.evaluate((el) => el.scrollTo(0, 0));
  await page.waitForTimeout(300);
  expect(await b.evaluate((el) => el.scrollTop)).toBe(200);
});

const corners = (px: number) => [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: px, unit: "px" } }];

test("a pair an agent proposes through MCP shows on a session waiting for one", async ({ page, request }) => {
  await page.goto("/");
  await page.getByLabel("Pair", { exact: true }).selectOption("control-corners.json");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Scrap the round" }).click();
  await expect(page.getByRole("heading", { name: "Next" })).toBeVisible();
  const id = page.url().split("/sessions/")[1] ?? "";
  const answer = await request.post("/mcp", {
    headers: { accept: "application/json, text/event-stream", "content-type": "application/json", "mcp-protocol-version": "2025-11-25" },
    data: {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "propose_pair",
        arguments: {
          prompt: "Corners from an agent",
          session: id,
          candidates: { a: { by: "test-model", tokens: corners(3) }, b: { by: "test-model", tokens: corners(5) } },
        },
      },
    },
  });
  expect((await answer.json()).result.structuredContent.shown).toBe(true);
  await expect(page.getByRole("heading", { name: "Round 2: Corners from an agent" })).toBeVisible();
  await expect(page.getByText("Proposed by an agent")).toBeVisible();
});

const mcp = (request: APIRequestContext, name: string, args: Record<string, unknown>) =>
  request.post("/mcp", {
    headers: { accept: "application/json, text/event-stream", "content-type": "application/json", "mcp-protocol-version": "2025-11-25" },
    data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
  });

test("a prompt starts the chosen agent, whose pair becomes the round, and Try again asks it for another", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("What to make").fill("Softer corners on controls");
  await page.getByLabel("Answered by").selectOption("test-agent");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Round 1: Corners from the test agent" })).toBeVisible();
  await expect(page.getByText("Round 1 is ready.")).toBeVisible();
  for (const side of ["a", "b"]) await expect(page.locator(`[data-side=${side}]`)).toHaveAttribute("data-check", "passed");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Try again.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Round 2: Corners from the test agent" })).toBeVisible();
});

test("an agent that fails says why in the conversation, and can be run again", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("What to make").fill("A chip that reads less like a button");
  await page.getByLabel("Answered by").selectOption("broken-agent");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText("Broken agent stopped with exit code 3: no model available")).toBeVisible();
  await expect(page.getByRole("button", { name: "Run Broken agent again" })).toBeVisible();
});

test("any agent connected over MCP can take a request, and give it back with a reason", async ({ page, request }) => {
  await page.goto("/");
  await page.getByLabel("What to make").fill("A color picker");
  await page.getByLabel("Answered by").selectOption("");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText("Waiting for an agent connected over MCP to take it.")).toBeVisible();
  const id = page.url().split("/sessions/")[1] ?? "";
  const taken = (await (await mcp(request, "await_request", { agent: "terminal agent", wait: 5 })).json()).result.structuredContent;
  expect(taken.session).toBe(id);
  expect(taken.request.text).toBe("A color picker");
  await expect(page.getByText("terminal agent is working on it.")).toBeVisible();
  await mcp(request, "say", { session: id, agent: "terminal agent", text: "Self has no color input yet.", give_up: true });
  await expect(page.getByText("Self has no color input yet.")).toBeVisible();
  await expect(page.getByText("Waiting for an agent connected over MCP to take it.")).toBeVisible();
});
