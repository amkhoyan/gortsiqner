// Astro rebuild of Gortsiqner (proof of concept, served under /new on stage).
//
// The tools themselves are NOT rewritten: every tool component, store and lib
// under ../src is reused as-is and hydrated as a React island. The few Next.js
// APIs that the client code touches (next/link, next/navigation, next-intl,
// next/dynamic) are aliased to small shims in ./src/shims, so the same source
// builds under both frameworks while the migration is in progress.
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { fileURLToPath } from "node:url";

const r = (p) => fileURLToPath(new URL(p, import.meta.url));
const env = (k, d = "") => JSON.stringify(process.env[k] ?? d);

// The "calm" look (see src/styles/calm.css): lower the heavy font weights in
// the shared shell's CSS modules for this build only, so the Next.js site is
// untouched while the two are compared.
const WEIGHTS = { 900: 700, 800: 650, 750: 620, 700: 600, 650: 560 };
const calmWeights = {
  name: "calm-weights",
  enforce: "pre",
  transform(code, id) {
    if (!/\/src\/components\/(redesign|layout|template|support|tool-seo|legal)\/.*\.css(\?|$)/.test(id)) return null;
    return code.replace(/font-weight:\s*(\d{3})/g, (m, w) => (WEIGHTS[w] ? `font-weight: ${WEIGHTS[w]}` : m));
  },
};

// Where the site is mounted. /new while it sits next to the Next.js export.
const BASE = process.env.ASTRO_BASE ?? "/new";

export default defineConfig({
  site: process.env.ASTRO_SITE ?? "https://stage.gortsiqner.xyz",
  base: BASE,
  trailingSlash: "ignore",
  outDir: process.env.ASTRO_OUT ?? r("./dist"),
  // Big runtime assets (pdf worker, ffmpeg, tesseract, fonts, mockups) are
  // served from the existing site root, so nothing is copied twice.
  publicDir: r("./public"),
  build: { format: "directory", inlineStylesheets: "auto" },
  integrations: [react()],
  vite: {
    plugins: [calmWeights],
    resolve: {
      alias: [
        { find: /^@\//, replacement: r("../src/") + "/" },
        { find: /^next\/link$/, replacement: r("./src/shims/next-link.tsx") },
        { find: /^next\/navigation$/, replacement: r("./src/shims/next-navigation.ts") },
        { find: /^next\/dynamic$/, replacement: r("./src/shims/next-dynamic.tsx") },
        { find: /^next-intl$/, replacement: r("./src/shims/next-intl.ts") },
        { find: /^next$/, replacement: r("./src/shims/next.ts") },
        { find: /^server-only$/, replacement: r("./src/shims/empty.ts") },
        { find: /^client-only$/, replacement: r("./src/shims/empty.ts") },
        { find: /^~astro\//, replacement: r("./src/") + "/" },
      ],
    },
    define: {
      "process.env.NEXT_PUBLIC_STATIC_EXPORT": JSON.stringify(""),
      // Assets are fetched from the site root (see publicDir above).
      "process.env.NEXT_PUBLIC_BASE_PATH": env("ASSET_BASE_PATH", ""),
      "process.env.NEXT_PUBLIC_INDEXABLE": env("INDEXABLE", "0"),
      "process.env.NEXT_PUBLIC_FFMPEG_BASE_URL": env("FFMPEG_BASE_URL"),
      "process.env.NEXT_PUBLIC_STAGE_LABEL": env("STAGE_LABEL", "ASTRO"),
      "process.env.NEXT_PUBLIC_FEEDBACK_ENABLED": env("NEXT_PUBLIC_FEEDBACK_ENABLED", "0"),
      "process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY": env("NEXT_PUBLIC_TURNSTILE_SITE_KEY"),
      "process.env.VITEST": JSON.stringify(""),
      "import.meta.env.ASTRO_BASE": JSON.stringify(BASE),
    },
    // Top-level await loads the active locale's messages before hydration.
    build: { target: "es2022", chunkSizeWarningLimit: 4000 },
    ssr: { noExternal: [/^@radix-ui/, "lucide-react", /^@phosphor-icons/] },
  },
});
