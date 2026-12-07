# Gortsiqner on Astro (preview)

An Astro build of the site that reuses the existing code in `../src` instead of
rewriting it. Served at `/new` on stage for review.

```bash
bun run astro:dev     # dev server at http://localhost:4321/new/
bun run astro:build   # static site in astro/dist (627 pages, ~30 s)
```

## How it works

- **Pages are Astro, tools are React islands.** The header, sidebar, home,
  category, settings, feedback and legal pages and every tool hydrate as
  islands (`src/islands`). The tool's About / How to / FAQ block is rendered to
  static HTML at build time and ships no JavaScript.
- **One page per tool per language.** `scripts/gen-tools.mjs` reads
  `src/app/tools/<slug>/page.tsx` and writes an island plus two pages
  (`/tools/<slug>` for Armenian, `/[lang]/tools/<slug>` for en and ru). The
  output is git-ignored and regenerated on every build, so a tool added to the
  Next.js app shows up here automatically. Tools that need build-time data
  (phone-mockups) have a hand-written layout and are listed in `MANUAL`.
- **Real URLs per language.** `/new/…` is Armenian, `/new/en/…` and
  `/new/ru/…` are English and Russian, each with its own `<title>`,
  `hreflang` alternates and translated HTML. The language menu navigates
  between them.
- **Next.js shims.** `next/link`, `next/navigation`, `next/dynamic` and
  `next-intl` are aliased to `src/shims` (next-intl's client API is `use-intl`
  underneath). Components don't change.
- **Messages.** Each language's JSON is one cached chunk, loaded once per page
  before hydration (`src/islands/messages.ts`) instead of being inlined into
  every page.
- **Assets** (pdf.js worker, ffmpeg, tesseract, fonts, mockups) are loaded from
  the site root, where the Next.js export already puts them. A standalone
  deploy would point `publicDir` at `../public`.

## Not done yet

- Blog, alternatives/comparisons, collections, `/x` and `/gh` pages.
- Languages other than hy, en and ru (adding one is a line in `src/lib/site.ts`
  plus a loader in `src/islands/messages.ts`).
- Sitemap, robots, OG images, `llms.txt`.
