import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { onRequest, ownAuthApi, credentialsOf } from "../../../functions/_middleware";

const HASH = createHash("sha256").update("user:p@ss:word").digest("hex");
const basic = (s: string) => "Basic " + Buffer.from(s, "utf8").toString("base64");

async function call(url: string, auth: string | null, hash: string | undefined = HASH) {
  const headers = new Headers();
  if (auth) headers.set("Authorization", auth);
  let reached = false;
  const res = await onRequest({
    request: new Request(url, { headers }),
    env: { STAGE_AUTH_SHA256: hash },
    next: async () => {
      reached = true;
      return new Response("ok");
    },
  });
  return { res, reached };
}

describe("stage basic auth middleware", () => {
  it("asks for a login without credentials", async () => {
    const { res, reached } = await call("https://stage.gortsiqner.xyz/", null);
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toMatch(/^Basic /);
    expect(res.headers.get("X-Robots-Tag")).toContain("noindex");
    expect(reached).toBe(false);
  });

  it("rejects a wrong password", async () => {
    const { res } = await call("https://stage.gortsiqner.xyz/", basic("user:nope"));
    expect(res.status).toBe(401);
  });

  it("lets the right login through and marks it noindex", async () => {
    const { res, reached } = await call("https://stage.gortsiqner.xyz/tools/x/", basic("user:p@ss:word"));
    expect(reached).toBe(true);
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Robots-Tag")).toContain("noindex");
  });

  it("stays locked when no hash is configured", async () => {
    const { res } = await call("https://stage.gortsiqner.xyz/", basic("user:p@ss:word"), "");
    expect(res.status).toBe(401);
  });

  it("passes admin Bearer calls to /api/ only", async () => {
    expect(ownAuthApi("https://stage.gortsiqner.xyz/api/feedback", "Bearer abc")).toBe(true);
    expect(ownAuthApi("https://stage.gortsiqner.xyz/feedback/admin/", "Bearer abc")).toBe(false);
    expect(ownAuthApi("https://stage.gortsiqner.xyz/api/usage", null)).toBe(false);
    const page = await call("https://stage.gortsiqner.xyz/", "Bearer abc");
    expect(page.res.status).toBe(401);
  });

  it("parses credentials", () => {
    expect(credentialsOf(basic("a:b"))).toBe("a:b");
    expect(credentialsOf("Basic !!!")).toBeNull();
    expect(credentialsOf(basic("nocolon"))).toBeNull();
  });
});
