/**
 * Build-time switches for the static export (`scripts/static-export.sh`).
 *
 * The real app is server-rendered. The static export trades some features for
 * zero-server hosting (GitHub Pages): no request-time headers/cookies, no
 * locale-prefixed URLs, optional sub-path hosting. Code that differs between
 * the two builds branches on the constants below instead of being patched by
 * the export script, so a refactor can't silently break the deploy: the CI
 * "Static export" workflow builds this variant on every push.
 *
 * Next inlines `process.env.NEXT_PUBLIC_*` at build time, so each constant is
 * fixed per build and the branch that does not apply never runs (server-only
 * calls such as `headers()` are never reached during the static prerender).
 * Keep each read a direct `process.env.NEXT_PUBLIC_X` member access, or
 * inlining stops working.
 *
 * Defaults describe the normal server build, so dev, tests and `bun run build`
 * are unaffected.
 */

/** True only in the static export build. */
export const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

/** Sub-path the static site is served under ("" for a domain root). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Whether pages may be indexed. Always true for the server build; the static
 * export is noindex unless built with INDEXABLE=1 (production is, staging not).
 */
export const INDEXABLE =
  !STATIC_EXPORT || process.env.NEXT_PUBLIC_INDEXABLE === "1";

/**
 * Where ffmpeg.wasm's core (ffmpeg-core.js / .wasm) is fetched from. Empty
 * means the site's own /ffmpeg folder. Cloudflare Pages rejects files over
 * 25 MiB and the wasm is ~31 MB, so the stage build points this at a CDN copy
 * of the same @ffmpeg/core version.
 */
export const FFMPEG_BASE_URL = process.env.NEXT_PUBLIC_FFMPEG_BASE_URL ?? "";

/** Text for a fixed corner ribbon (e.g. "STAGING"); empty for none. */
export const STAGE_LABEL = process.env.NEXT_PUBLIC_STAGE_LABEL ?? "";

/**
 * Prefix an absolute public-asset URL (`/pdf.worker.min.mjs`) with the base
 * path. Next adds basePath to links and `_next` assets on its own, but not to
 * plain strings handed to workers, `fetch` or third-party loaders.
 */
export function assetPath(path: string): string {
  return `${BASE_PATH}${path}`;
}

/**
 * A static stand-in for `cookies()` / `headers()` results: reads nothing.
 * Request-time locale lookups fall back to the default locale.
 */
export const NO_COOKIES = {
  get: (_name: string): { value: string } | undefined => undefined,
};

/**
 * Whether the site has the feedback backend (functions/api/feedback.ts, a
 * Cloudflare Pages Function with a D1 database). Only the stage build sets it;
 * elsewhere the Feedback page opens a prefilled GitHub issue instead.
 */
export const FEEDBACK_ENABLED = process.env.NEXT_PUBLIC_FEEDBACK_ENABLED === "1";

/** Cloudflare Turnstile site key for the feedback form; empty = no widget. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

/**
 * Anonymous per-tool open counter (functions/api/usage.ts). Off unless a build
 * sets NEXT_PUBLIC_USAGE_STATS_ENABLED=1. Stage does not set it: visits to the
 * (password-protected) stage site are not counted. The server also drops any
 * count that does not come from production.
 */
export const USAGE_STATS_ENABLED = process.env.NEXT_PUBLIC_USAGE_STATS_ENABLED === "1";
