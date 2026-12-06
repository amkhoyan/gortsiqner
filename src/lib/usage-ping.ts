/**
 * Anonymous "tool opened" counter for the stage build (functions/api/usage.ts).
 *
 * Sends only the tool slug. No cookies, no ids, nothing the tool processes.
 * Counts each tool once per browser tab session (sessionStorage stays in the
 * browser), so reloads don't inflate numbers. Skipped when the browser asks
 * not to be tracked (Global Privacy Control or Do Not Track).
 */

import { BASE_PATH, USAGE_STATS_ENABLED } from "@/lib/build-target";

const SEEN_KEY = "bt_usage_seen";

export function pingToolOpen(slug: string): void {
  if (!USAGE_STATS_ENABLED || typeof window === "undefined") return;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl === true || nav.doNotTrack === "1") return;

  let seen: string[] = [];
  try {
    seen = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]");
    if (!Array.isArray(seen)) seen = [];
  } catch {
    seen = [];
  }
  if (seen.includes(slug)) return;
  try {
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, slug]));
  } catch {
    /* private mode: still count once per page load */
  }

  void fetch(`${BASE_PATH}/api/usage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tool: slug }),
    keepalive: true,
    credentials: "omit",
  }).catch(() => {});
}
