import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// Sessions a test starts are written to history/ like any other; each test removes the ones it made. A pick is a
// real commit in this repository: a test that picks takes its commits back off afterwards (see undoCommits).
const historyDir = join(import.meta.dirname, "..", "history");
const repo = join(import.meta.dirname, "..", "..", "..");
const git = (...args: string[]): string => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
const sessions = (): Set<string> => new Set(readdirSync(historyDir, { withFileTypes: true }).flatMap((f) => (f.isFile() ? [f.name] : [])));
let before = new Set<string>();
let head = "";
test.beforeEach(() => {
  mkdirSync(historyDir, { recursive: true });
  before = sessions();
  head = git("rev-parse", "HEAD");
});
test.afterEach(() => {
  for (const f of sessions()) if (!before.has(f)) rmSync(join(historyDir, f));
});

/** Takes back the commits a test's picks and release made, only when every one of them is the app's. --keep leaves
 *  anything uncommitted alone, and refuses rather than lose it. */
function undoCommits(): void {
  const made = git("log", "--format=%s", `${head}..HEAD`).split("\n").filter(Boolean);
  if (made.length && made.every((s) => s.startsWith("Review round ") || s.startsWith("Release Self "))) git("reset", "--keep", head);
}

const startPlan = async (page: Page, plan: string) => {
  await page.goto("/");
  await page.getByText("Start from a plan file").click();
  await page.getByLabel("Plan", { exact: true }).selectOption(plan);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/\/sessions\//);
};
const bothPass = async (page: Page) => {
  for (const side of ["a", "b"]) await expect(page.locator(`[data-side=${side}]`)).toHaveAttribute("data-check", "passed");
};

test("the components bring no styles of their own: without the Self adapter the browser's defaults show", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ask for a session" })).toBeVisible();
  await page.evaluate(() => {
    for (const s of document.querySelectorAll('style, link[rel="stylesheet"]')) s.remove();
  });
  expect(await page.evaluate(() => getComputedStyle(document.body).margin)).toBe("8px");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("h1") as Element).fontSize)).toBe("32px");
});

test("a session's rounds come up front; keep and retry move on, and retried rounds go into a follow-up", async ({ page }) => {
  await startPlan(page, "controls.json");
  await expect(page.getByRole("heading", { name: "Round 1 of 3: Controls with softer or sharper corners" })).toBeVisible();
  await expect(page.getByText("In review: 3 rounds and 3 not decided.")).toBeVisible();
  await bothPass(page);
  await expect(page.getByTitle("Candidate A, drawn")).toBeVisible();
  await page.getByRole("button", { name: "Keep current" }).click();
  await expect(page.getByRole("heading", { name: /^Round 2 of 3:/ })).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("alert")).toContainText("say why both are wrong");
  await page.getByLabel("Why both are wrong").fill("Both still read as buttons");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("heading", { name: /^Round 3 of 3:/ })).toBeVisible();
  await page.getByRole("button", { name: "Keep current" }).click();
  await expect(page.getByRole("heading", { name: "Finish the session" })).toBeVisible();
  await expect(page.getByText("Nothing was picked, so finishing makes no release.")).toBeVisible();
  await expect(page.getByText("1 retried round goes into a follow-up session")).toBeVisible();
  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Finished" })).toBeVisible();
  // Ended: a summary to read, with no verdict, tweak or finish left on the page.
  await expect(page.getByText("This session has ended and can't be changed.")).toBeVisible();
  await expect(page.getByText("It changed nothing in the system.")).toBeVisible();
  await expect(page.getByText("Finished: 3 rounds, 2 kept as is, and 1 retried.")).toBeVisible();
  await expect(page.getByText("A, by hand: `size-radius-ctl` to 0px")).toBeHidden();
  await page.getByText("Full view").click();
  await expect(page.getByText("A, by hand: `size-radius-ctl` to 0px")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Both still read as buttons" })).toBeVisible();
  for (const name of ["Keep current", "Retry", "Pick A", "Finish"]) await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("link", { name: "The retried rounds went into a follow-up session" }).click();
  await expect(page.getByRole("heading", { name: "Control shapes and tones: retried rounds" })).toBeVisible();
  await expect(page.getByText("2. A chip that reads less like a button: Both still read as buttons")).toBeVisible();
  await expect(page.getByText("Waiting for an agent connected over MCP to take it.")).toBeVisible();
});

test("a pick is committed at once, and finishing makes the release in one more commit", async ({ page }) => {
  try {
    await startPlan(page, "controls.json");
    await bothPass(page);
    await page.getByRole("button", { name: "Pick B" }).click();
    await expect(page.getByRole("heading", { name: /^Round 2 of 3:/ })).toBeVisible();
    const [pick] = git("log", "--format=%s%n%b", "-1").split("\n");
    expect(pick).toBe("Review round 1/3: Controls with softer or sharper corners");
    expect(readFileSync(join(repo, "systems", "self", "STYLES.md"), "utf8")).toContain("`size-radius-ctl` 6 for controls");
    await page.getByText("End the session now").click();
    const version = await page.getByLabel(/^New version/).inputValue();
    await expect(page.getByLabel("CHANGELOG entry")).toHaveValue(/### Breaking/);
    await page.getByRole("button", { name: "Release and finish" }).click();
    await expect(page.getByText(`Released ${version} in`)).toBeVisible();
    await expect(page.getByText(/^Round 1, Controls with softer or sharper corners: picked B, `size-radius-ctl` to 6px/)).toBeVisible();
    expect(git("log", "--format=%s", "-1")).toMatch(new RegExp(`^Release Self ${version.replace(/\./g, "\\.")}: Control shapes and tones$`));
    expect(git("status", "--porcelain", "--", "systems")).toBe("");
  } finally {
    undoCommits();
  }
});

test("a tweak is tried and drawn again, and can be put back", async ({ page }) => {
  await startPlan(page, "controls.json");
  const a = page.locator("[data-side=a]");
  await expect(a).toHaveAttribute("data-check", "passed");
  const field = a.getByLabel("tokens.json#size-radius-ctl › value");
  await field.fill("4");
  await expect(a.getByText("was 0")).toBeVisible();
  await a.getByRole("button", { name: /Put back/ }).click();
  await expect(a.getByText("was 0")).toHaveCount(0);
  await expect(field).toHaveValue("0");
});

test("with the lock on, scrolling one candidate's values scrolls the other's, and with it off they move alone", async ({ page }) => {
  await startPlan(page, "alert-screen.json");
  await bothPass(page);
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

const mcp = (request: APIRequestContext, name: string, args: Record<string, unknown>) =>
  request.post("/mcp", {
    headers: { accept: "application/json, text/event-stream", "content-type": "application/json", "mcp-protocol-version": "2025-11-25" },
    data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
  });

const ask = async (page: Page, text: string, agent: string) => {
  await page.goto("/");
  await page.getByLabel("What the session is about").fill(text);
  await page.getByLabel("Answered by").selectOption(agent);
  await page.getByRole("button", { name: "Ask", exact: true }).click();
};

test("asking in the chat starts the chosen agent, whose session shows up ready to review", async ({ page }) => {
  await ask(page, "Softer corners everywhere", "test-agent");
  await expect(page.getByText("2 rounds are ready.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Sessions to review" }).getByRole("link", { name: "Corners from the test agent" })).toBeVisible();
  await page.getByRole("region", { name: "Ask for a session" }).getByRole("link", { name: "Corners from the test agent" }).click();
  await expect(page.getByRole("heading", { name: "Round 1 of 2: Control corners" })).toBeVisible();
  await bothPass(page);
});

test("an agent that fails says why in the chat, and can be run again", async ({ page }) => {
  await ask(page, "A chip that reads less like a button", "broken-agent");
  await expect(page.getByText("Broken agent stopped with exit code 3: no model available")).toBeVisible();
  await expect(page.getByRole("button", { name: "Run Broken agent again" })).toBeVisible();
});

test("any agent connected over MCP can take a request, and give it back with a reason", async ({ page, request }) => {
  await ask(page, "A color picker", "");
  await expect(page.getByText("Waiting for an agent connected over MCP to take it.")).toBeVisible();
  const taken = (await (await mcp(request, "await_request", { agent: "terminal agent", wait: 5 })).json()).result.structuredContent;
  expect(taken.request.text).toBe("A color picker");
  await expect(page.getByText("terminal agent is working on it.")).toBeVisible();
  await mcp(request, "say", { session: taken.session, agent: "terminal agent", text: "Self has no color input yet.", give_up: true });
  await expect(page.getByText("Self has no color input yet.")).toBeVisible();
  await expect(page.getByText("Waiting for an agent connected over MCP to take it.")).toBeVisible();
  await page.getByRole("button", { name: "Drop it" }).click();
  await expect(page.getByRole("region", { name: "History" }).getByRole("link", { name: "A color picker" })).toBeVisible();
});

test("an ended session takes no more changes, and starts a new session instead", async ({ page, request }) => {
  await ask(page, "A color picker", "");
  const taken = (await (await mcp(request, "await_request", { agent: "terminal agent", wait: 5 })).json()).result.structuredContent;
  await page.getByRole("button", { name: "Drop it" }).click();
  await expect(page.getByRole("region", { name: "History" }).getByRole("link", { name: "A color picker" })).toBeVisible();
  // Over MCP too: an ended session takes neither words nor rounds.
  const said = (await (await mcp(request, "say", { session: taken.session, agent: "terminal agent", text: "Late." })).json()).result;
  expect(said.isError).toBe(true);
  const { title, prompt, rounds } = JSON.parse(readFileSync(join(import.meta.dirname, "..", "plans", "controls.json"), "utf8"));
  const proposed = (await (await mcp(request, "propose_session", { session: taken.session, title, prompt, rounds })).json()).result;
  expect(proposed.isError).toBe(true);
  await page.getByRole("region", { name: "History" }).getByRole("link", { name: "A color picker" }).click();
  await expect(page.getByText("This session has ended and can't be changed.")).toBeVisible();
  await page.getByRole("button", { name: "Start a new session from this one" }).click();
  await expect(page.getByRole("heading", { name: "A color picker, again" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Carries on from an earlier session" })).toHaveAttribute("href", `/sessions/${taken.session}`);
  await expect(page.getByText(/which committed nothing\./)).toBeVisible();
});

test("Copy MCP settings puts this app's MCP server on the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Copy MCP settings" }).click();
  await expect(page.getByText("Copied: paste it into your MCP client's settings")).toBeVisible();
  const copied = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(copied).toEqual({ mcpServers: { "design-review": { type: "http", url: "http://127.0.0.1:5311/mcp" } } });
});

test("views added from the gallery go with the next request as references, until they are reset", async ({ page, request }) => {
  const file = join(historyDir, "chat", "references.json");
  const saved = existsSync(file) ? readFileSync(file, "utf8") : null;
  try {
    rmSync(file, { force: true });
    await page.goto("/");
    await expect(page.getByText("No views in the chat yet.")).toBeVisible();
    await page.getByRole("link", { name: "Open the gallery" }).click();
    await expect(page.getByRole("heading", { name: /components$/ })).toBeVisible();
    // A tile opens the view's own screen; Back returns to the grid, with focus on the tile's name.
    const chip = page.getByRole("listitem", { name: "chip", exact: true });
    await expect(chip.getByTitle("Component chip, drawn")).toBeAttached();
    await chip.getByRole("link", { name: "chip", exact: true }).click();
    await expect(page).toHaveURL(/\/gallery\?view=self\/component\/chip$/);
    const detail = page.getByRole("region", { name: "Component chip" });
    await expect(detail.getByTitle("Component chip, drawn")).toBeVisible();
    await detail.getByRole("button", { name: "Add to chat" }).click();
    await expect(detail.getByRole("button", { name: "Remove from chat" })).toHaveAttribute("aria-pressed", "true");
    await detail.getByRole("button", { name: "Back to the gallery" }).click();
    await expect(detail).toBeHidden();
    await expect(chip.getByRole("link", { name: "chip", exact: true })).toBeFocused();
    await expect(chip.getByRole("button", { name: "Remove from chat" })).toBeVisible();
    const screen = page.getByRole("listitem", { name: "alert-settings" });
    await screen.scrollIntoViewIfNeeded();
    await screen.getByRole("button", { name: "Add to chat" }).click();
    await expect(page.getByText("2 views in the chat")).toBeVisible();
    await page.getByRole("button", { name: "Remove Screen alert-settings from the chat" }).click();
    await expect(page.getByText("1 view in the chat")).toBeVisible();
    await expect(screen.getByRole("button", { name: "Add to chat" })).toBeVisible();

    await ask(page, "Make it quieter", "");
    await expect(page.getByText("1 view in the chat")).toBeVisible();
    const taken = (await (await mcp(request, "await_request", { agent: "terminal agent", wait: 5 })).json()).result.structuredContent;
    expect(taken.request.text).toBe(
      "Make it quieter\n\nThe person picked these views in the gallery as references; the request is about them:\n- component chip (systems/self/components/chip.json)",
    );
    await expect(page.getByRole("list", { name: "Views the request is about" }).getByText("Component chip")).toBeVisible();
    await page.getByRole("button", { name: "Reset references" }).click();
    await expect(page.getByText("No views in the chat yet.")).toBeVisible();
    await page.getByRole("button", { name: "Drop it" }).click();
  } finally {
    if (saved === null) rmSync(file, { force: true });
    else writeFileSync(file, saved);
  }
});
