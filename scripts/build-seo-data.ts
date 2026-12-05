// Writes the tool SEO block (About / How to / FAQ / Related) for every tool in
// every non-default locale as public/seo-data/<locale>/<slug>.json. The static
// site renders each page only in the default locale; SeoLocaleSwitch fetches
// these to show the block in the visitor's language.
// Run from the repo root:  bun scripts/build-seo-data.ts [outDir]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// `server-only` is a guard Next.js resolves itself; outside Next it is a no-op.
// (Bun global typed inline: the repo doesn't ship bun-types.)
type BunPluginBuilder = { module(id: string, load: () => { exports: object; loader: "object" }): void };
const { Bun } = globalThis as unknown as {
  Bun: { plugin(p: { name: string; setup(build: BunPluginBuilder): void }): void };
};
Bun.plugin({
  name: "server-only-stub",
  setup(build) {
    build.module("server-only", () => ({ exports: {}, loader: "object" }));
  },
});
const { getAllTools } = await import("../src/lib/tools-config");
const { defaultLocale, localeCodes } = await import("../src/lib/locales");
const { buildSeoData } = await import("../src/lib/tool-seo-data");

const out = process.argv[2] ?? join(process.cwd(), "public", "seo-data");
const slugs = [...new Set(getAllTools().map((t) => t.href.replace(/^\/tools\//, "")))];
let files = 0;
for (const locale of localeCodes) {
  if (locale === defaultLocale) continue;
  mkdirSync(join(out, locale), { recursive: true });
  for (const slug of slugs) {
    const built = await buildSeoData(slug, locale);
    // `data: null` = no block in this language (render nothing, not Armenian).
    writeFileSync(join(out, locale, `${slug}.json`), JSON.stringify({ data: built?.data ?? null }));
    files++;
  }
}
console.log(`seo-data: ${files} files (${slugs.length} tools) -> ${out}`);
