import { expect, test } from "vitest";
import { isLocalRequest } from "./local.ts";

const request = (headers: Record<string, string>, method = "GET") => new Request("http://127.0.0.1:5311/mcp", { method, headers });

test("a request naming another host is refused, as DNS rebinding would send it", () => {
  expect(isLocalRequest(request({ host: "evil.example:5311" }))).toBe(false);
  expect(isLocalRequest(request({ host: "localhost:5311" }))).toBe(true);
});

test("a change from another page is refused, and one from this tool's own page taken", () => {
  expect(isLocalRequest(request({ host: "127.0.0.1:5311", origin: "https://evil.example", "sec-fetch-site": "cross-site" }, "POST"))).toBe(false);
  expect(isLocalRequest(request({ host: "127.0.0.1:5311", origin: "http://127.0.0.1:5311", "sec-fetch-site": "same-origin" }, "POST"))).toBe(true);
});

test("a local program's POST, with no page behind it, is taken", () => {
  expect(isLocalRequest(request({ host: "127.0.0.1:5311" }, "POST"))).toBe(true);
  expect(isLocalRequest(request({ host: "127.0.0.1:5311", "sec-fetch-site": "cross-site" }, "POST"))).toBe(false);
});
