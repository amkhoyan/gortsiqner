/**
 * HTTP Basic Auth for the whole stage site (Cloudflare Pages middleware).
 *
 * Runs in front of every request to the `gortsiqner-stage` Pages project:
 * stage.gortsiqner.xyz, gortsiqner-stage.pages.dev and every branch preview
 * (<branch>.gortsiqner-stage.pages.dev). Production is GitHub Pages and never
 * sees this file, so it stays public.
 *
 * Only the SHA-256 of "user:password" is kept (STAGE_AUTH_SHA256 in
 * wrangler.toml). To change the login:
 *   printf %s "USER:NEW_PASSWORD" | shasum -a 256
 * and put the hash in wrangler.toml. If the hash is missing the site stays
 * locked (fail closed).
 *
 * Every response also carries `X-Robots-Tag: noindex` so search engines never
 * index stage, even if they get a page some other way.
 */

interface Env {
  STAGE_AUTH_SHA256?: string;
}
type Ctx = { request: Request; env: Env; next: () => Promise<Response> };

const REALM = "Gortsiqner stage";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time comparison of two equal-length hex strings. */
function sameHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Decodes "Basic base64(user:pass)" to "user:pass" (UTF-8), or null. */
export function credentialsOf(header: string | null): string | null {
  if (!header) return null;
  const m = /^Basic\s+([A-Za-z0-9+/=]+)\s*$/i.exec(header);
  if (!m) return null;
  try {
    const bin = atob(m[1]);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const text = new TextDecoder().decode(bytes);
    return text.includes(":") ? text : null;
  } catch {
    return null;
  }
}

export async function isAuthorized(header: string | null, expectedHash?: string): Promise<boolean> {
  const expected = expectedHash?.trim().toLowerCase();
  if (!expected) return false;
  const creds = credentialsOf(header);
  if (!creds) return false;
  return sameHex(await sha256(creds), expected);
}

function noindex(res: Response): Response {
  const out = new Response(res.body, res);
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  return out;
}

/**
 * Admin API calls (GET /api/feedback, GET /api/usage from /feedback/admin)
 * send `Authorization: Bearer <admin token>`, which replaces the browser's
 * Basic credentials. Those handlers check the admin token themselves, so
 * Bearer requests to /api/ skip Basic Auth; anything else still needs it.
 */
export function ownAuthApi(url: string, header: string | null): boolean {
  return new URL(url).pathname.startsWith("/api/") && /^Bearer\s+\S/i.test(header ?? "");
}

export const onRequest = async ({ request, env, next }: Ctx): Promise<Response> => {
  const header = request.headers.get("Authorization");
  if (ownAuthApi(request.url, header)) return noindex(await next());

  if (!(await isAuthorized(header, env.STAGE_AUTH_SHA256))) {
    return new Response("Authentication required.\n", {
      status: 401,
      headers: {
        "WWW-Authenticate": `Basic realm="${REALM}", charset="UTF-8"`,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }
  return noindex(await next());
};
