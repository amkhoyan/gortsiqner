/**
 * Tool usage counter (Cloudflare Pages Function). Counts production visits only;
 * stage, branch previews and dev are not tracked (POST returns 204, stores nothing).
 *
 * The minimum needed to see which tools people open, and nothing else:
 *
 *   POST /api/usage  JSON {tool}  → 204. Adds 1 to today's counter for that tool
 *                    in the environment (stage/prod/preview/dev) the page runs on.
 *   GET  /api/usage  Authorization: Bearer <admin token>, optional ?days=1..365
 *                    and ?env=stage|prod|preview|dev (default: all)
 *                    → per-tool and per-day totals split by environment.
 *
 * Storage is one row per (UTC day, environment, tool slug) holding a number,
 * in table tool_opens. The environment is decided here, from the page's
 * origin (or the request host), never from the request body. No visit rows,
 * no IP (not even hashed), no user agent, no cookies, no referrer, no locale,
 * nothing a tool processes. A counter cannot tell one visitor from another.
 *
 * Same D1 database and admin token as the feedback endpoint (feedback.ts);
 * schema in functions/schema.sql.
 */

interface D1Result<T> {
  results: T[];
}
interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(sql: string): D1Stmt;
}
interface Env {
  FEEDBACK_DB: D1Database;
  ADMIN_TOKEN_SHA256?: string;
}
type Ctx = { request: Request; env: Env };

const ENVS = ["stage", "prod", "preview", "dev"] as const;

/** Same mapping as feedback.ts: which deployment the page that sent this runs on. */
function envOf(hostname: string): string {
  if (hostname === "gortsiqner.xyz" || hostname === "www.gortsiqner.xyz") return "prod";
  if (hostname === "stage.gortsiqner.xyz" || hostname === "gortsiqner-stage.pages.dev") return "stage";
  if (hostname.endsWith(".gortsiqner-stage.pages.dev")) return "preview";
  return "dev";
}

// Tool slugs are lowercase words joined by dashes ("image-editor").
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG = 64;

function json(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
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

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  // Same-origin only: the counter is called by this site's tool pages.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ ok: false, error: "forbidden" }, 403);
  }
  let body: { tool?: unknown };
  try {
    body = (await request.json()) as { tool?: unknown };
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const tool = typeof body.tool === "string" ? body.tool : "";
  if (!tool || tool.length > MAX_SLUG || !SLUG.test(tool)) {
    return json({ ok: false, error: "invalid" }, 400);
  }
  const where = envOf(new URL(origin ?? request.url).hostname);
  // Only production visits are counted; stage, previews and dev are not tracked.
  if (where !== "prod") return json(null, 204);
  await env.FEEDBACK_DB.prepare(
    "INSERT INTO tool_opens (day, env, tool, opens) VALUES (strftime('%Y-%m-%d','now'), ?, ?, 1) " +
      "ON CONFLICT (day, env, tool) DO UPDATE SET opens = opens + 1"
  )
    .bind(where, tool)
    .run();
  return json(null, 204);
}

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!env.ADMIN_TOKEN_SHA256 || !token || (await sha256(token)) !== env.ADMIN_TOKEN_SHA256) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  const raw = Number(new URL(request.url).searchParams.get("days") ?? 30);
  const days = Number.isFinite(raw) ? Math.min(365, Math.max(1, Math.floor(raw))) : 30;
  // Window includes today: days=1 is today only.
  const since = `-${days - 1} days`;
  const envParam = new URL(request.url).searchParams.get("env") ?? "";
  const only = (ENVS as readonly string[]).includes(envParam) ? envParam : "";
  // tool_usage_all = tool_opens plus the first, env-less counter (all stage).
  const filter = "WHERE day >= strftime('%Y-%m-%d','now',?) AND (? = '' OR env = ?)";
  const split =
    "SUM(opens) AS opens, " +
    "SUM(CASE WHEN env = 'stage' THEN opens ELSE 0 END) AS stage, " +
    "SUM(CASE WHEN env = 'prod' THEN opens ELSE 0 END) AS prod, " +
    "SUM(CASE WHEN env NOT IN ('stage','prod') THEN opens ELSE 0 END) AS other";

  type Split = { opens: number; stage: number; prod: number; other: number };
  const [tools, daily] = await Promise.all([
    env.FEEDBACK_DB.prepare(
      `SELECT tool, ${split}, MAX(day) AS last_day FROM tool_usage_all ${filter} GROUP BY tool ORDER BY opens DESC, tool`
    )
      .bind(since, only, only)
      .all<Split & { tool: string; last_day: string }>(),
    env.FEEDBACK_DB.prepare(`SELECT day, ${split} FROM tool_usage_all ${filter} GROUP BY day ORDER BY day`)
      .bind(since, only, only)
      .all<Split & { day: string }>(),
  ]);
  return json({ ok: true, days, env: only || "all", tools: tools.results, daily: daily.results });
}
