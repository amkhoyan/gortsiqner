import { adsTxt } from "@/lib/monetization";

// /ads.txt — IAB Authorized Digital Sellers list, built from the AdSense
// publisher id in src/lib/monetization.ts. Static, like /llms.txt.
export const dynamic = "force-static";

export function GET() {
  return new Response(adsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
