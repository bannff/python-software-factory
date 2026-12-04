// @vitest-environment node
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { proxyLocalMcp } from "../mcp-local-bff";
import { resetCredentialPreference } from "../mcp-local-credential-retry";

const TOKEN = "file-token-0123456789abcdef";
let dir: string;
let upstream: ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetCredentialPreference();
  dir = mkdtempSync(path.join(tmpdir(), "mcp-token-"));
  const file = path.join(dir, "local-mcp-token");
  writeFileSync(file, TOKEN);
  chmodSync(file, 0o600);
  process.env.MCP_LOCAL_AUTH = "true";
  process.env.MCP_LOCAL_TOKEN_FILE = file;
  process.env.API_URL = "http://127.0.0.1:18000";
  upstream = vi.fn(async () => new Response("{}", { status: 200, headers: { "content-type": "application/json" } }));
  vi.stubGlobal("fetch", upstream);
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(dir, { recursive: true, force: true });
  delete process.env.MCP_LOCAL_AUTH; delete process.env.MCP_LOCAL_TOKEN_FILE; delete process.env.API_URL;
});

const sent = (): Headers => (upstream.mock.calls[0][1] as RequestInit).headers as Headers;

describe("local MCP proxy header forwarding", () => {
  it("forwards the headers the server checks against the body", async () => {
    await proxyLocalMcp(new NextRequest("http://localhost:13000/mcp", {
      method: "POST",
      headers: {
        host: "localhost:13000", origin: "http://localhost:13000", "content-type": "application/json",
        "x-companion-x-local": "1", "mcp-method": "tools/call", "mcp-name": "list_bricks",
        "Mcp-Param-Brick": "games", cookie: "session=secret", "x-other": "nope",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_bricks" } }),
    }));
    const headers = sent();
    expect(headers.get("mcp-method")).toBe("tools/call");
    expect(headers.get("mcp-name")).toBe("list_bricks");
    expect(headers.get("mcp-param-brick")).toBe("games");
    expect(headers.get("cookie")).toBeNull();
    expect(headers.get("x-other")).toBeNull();
  });
});
