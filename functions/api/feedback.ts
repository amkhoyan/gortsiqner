/**
 * Feedback endpoint (Cloudflare Pages Function, stage only).
 *
 * This is the one place on the site that receives data from visitors. Every
 * tool runs in the browser; the Feedback page posts here and nothing else does.
 *
 *   POST /api/feedback  JSON {kind, tool?, message, contact?, page?, locale?, website?}
 *                       → 201 {ok:true}. `website` is a honeypot and must be empty.
 *                       The server adds env (stage/prod/preview/dev) from the host.
 *   GET  /api/feedback  Authorization: Bearer <admin token> → latest 500 rows.
 *
 * Storage: D1 database `gortsiqner-feedback`, bound as FEEDBACK_DB (wrangler.toml);
 * schema in functions/schema.sql. The admin token itself is never stored, only
 * its SHA-256 (ADMIN_TOKEN_SHA256 in wrangler.toml). IPs are never stored either,
 * only a salted hash used for the rate limit.
 *
 * Optional Turnstile: set TURNSTILE_SECRET (a Pages secret) and build the site
 * with NEXT_PUBLIC_TURNSTILE_SITE_KEY; without the secret the check is skipped.
 */

interface D1Result<T> {
  results: T[];
}
interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(sql: string): D1Stmt;
}
interface Env {
  FEEDBACK_DB: D1Database;
  ADMIN_TOKEN_SHA256?: string;
  TURNSTILE_SECRET?: string;
}
type Ctx = { request: Request; env: Env };

/**
 * Which deployment a message came from, decided here from the request's host
 * (never from the client), so it can't be spoofed by the form.
 */
function envOf(url: string): string {
  const host = new URL(url).hostname;
  if (host === "gortsiqner.xyz" || host === "www.gortsiqner.xyz") return "prod";
  if (host === "stage.gortsiqner.xyz" || host === "gortsiqner-stage.pages.dev") return "stage";
  if (host.endsWith(".gortsiqner-stage.pages.dev")) return "preview";
  return "dev";
}

const KINDS = new Set(["bug", "idea", "other"]);
const MAX_MESSAGE = 4000;
const MAX_SHORT = 200;
const PER_HOUR = 8;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function clean(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/\u0000/g, "").trim();
  return s ? s.slice(0, max) : null;
}

async function turnstileOk(secret: string, token: unknown, ip: string): Promise<boolean> {
  if (typeof token !== "string" || !token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const data = (await r.json().catch(() => ({}))) as { success?: boolean };
  return data.success === true;
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return json({ ok: false, error: "bad_request" }, 415);
  }
  // Same-origin only: the form lives on this site.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ ok: false, error: "forbidden" }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }

  // Honeypot: bots fill every field. Pretend success so they don't retry.
  if (typeof body.website === "string" && body.website.trim()) return json({ ok: true }, 201);

  const kind = typeof body.kind === "string" && KINDS.has(body.kind) ? body.kind : null;
  const message = clean(body.message, MAX_MESSAGE);
  if (!kind || !message || message.length < 3) {
    return json({ ok: false, error: "invalid" }, 400);
  }

  const ip = request.headers.get("cf-connecting-ip") ?? "";
  if (env.TURNSTILE_SECRET && !(await turnstileOk(env.TURNSTILE_SECRET, body.turnstile, ip))) {
    return json({ ok: false, error: "captcha" }, 403);
  }

  const ipHash = (await sha256(`gortsiqner-feedback:${ip}`)).slice(0, 32);
  const recent = await env.FEEDBACK_DB.prepare(
    "SELECT COUNT(*) AS n FROM feedback WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')"
  )
    .bind(ipHash)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= PER_HOUR) return json({ ok: false, error: "rate_limited" }, 429);

  await env.FEEDBACK_DB.prepare(
    "INSERT INTO feedback (env, kind, tool, message, contact, page, locale, user_agent, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(
      envOf(request.url),
      kind,
      clean(body.tool, MAX_SHORT),
      message,
      clean(body.contact, MAX_SHORT),
      clean(body.page, MAX_SHORT),
      clean(body.locale, 20),
      clean(request.headers.get("user-agent"), MAX_SHORT),
      ipHash
    )
    .run();

  return json({ ok: true }, 201);
}

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!env.ADMIN_TOKEN_SHA256 || !token || (await sha256(token)) !== env.ADMIN_TOKEN_SHA256) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  const { results } = await env.FEEDBACK_DB.prepare(
    "SELECT id, created_at, env, kind, tool, message, contact, page, locale, user_agent, status FROM feedback ORDER BY id DESC LIMIT 500"
  ).all();
  return json({ ok: true, items: results });
}
