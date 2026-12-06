# Stage environment (Cloudflare Pages)

| | Production | Staging | Stage |
|---|---|---|---|
| URL | https://gortsiqner.xyz | https://staging.gortsiqner.xyz | https://stage.gortsiqner.xyz |
| Deploys from | `main` | `staging` | `stage` |
| Workflow | `deploy-pages.yml` | `deploy-staging.yml` | `deploy-stage.yml` |
| Hosted by | GitHub Pages | GitHub Pages (`gortsiqner-staging` repo) | Cloudflare Pages project `gortsiqner-stage` |

Stage is the integration branch for bigger changes (redesign and so on). It is
`noindex`, has `robots.txt: Disallow: /` and shows a **STAGE** ribbon.

DNS for gortsiqner.xyz stays at GoDaddy; only the `stage` subdomain points at
Cloudflare, so production and staging are untouched.

Cloudflare Pages refuses files over 25 MiB, so the stage build loads ffmpeg's
wasm core (~31 MB) from jsDelivr, pinned to the `@ffmpeg/core` version in
`package.json`. Update the URL in `deploy-stage.yml` if that version changes.

## Everyday use

```bash
git checkout stage
git push origin stage   # builds and uploads stage.gortsiqner.xyz (~6 min)
```

## One-time setup (done 2026-12-06)

- Pages project `gortsiqner-stage` (production branch `stage`) in Cloudflare
  account `223b47ca8fed3ef0a24979f2e28a2bce`. It was created with `--force`,
  since current wrangler otherwise makes a Worker, and Workers custom domains
  need DNS on Cloudflare.
- Custom domain `stage.gortsiqner.xyz` added to the project; GoDaddy has a
  `CNAME stage → gortsiqner-stage.pages.dev`.
- GitHub secrets: `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (a custom
  token with *Account · Cloudflare Pages · Edit*, made at
  dash.cloudflare.com/profile/api-tokens). Without them the workflow skips.

Manual deploy from a Mac (after `npx wrangler login`):

```bash
npx wrangler pages deploy site --project-name=gortsiqner-stage --branch=stage
```

## Feedback (stage only)

The Feedback page (`/feedback`) is the one part of the site that sends data.
On stage it posts to a Cloudflare Pages Function, `functions/api/feedback.ts`,
which stores rows in the D1 database `gortsiqner-feedback` (binding
`FEEDBACK_DB`, set in `wrangler.toml`; schema in `functions/schema.sql`).
Builds without `NEXT_PUBLIC_FEEDBACK_ENABLED=1` (production, dev) open a
prefilled GitHub issue instead. Every tool page has a "Report a problem" link
to `/feedback?kind=bug&tool=<slug>`.

Spam: a honeypot field and at most 8 messages per hour per visitor (only a
salted hash of the IP is stored). Optional Turnstile: create a widget in the
Cloudflare dashboard, add its secret as the Pages secret `TURNSTILE_SECRET`
and its site key as `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in `deploy-stage.yml`.

Reading feedback:

- `/feedback/admin` asks for the admin token and lists submissions. Only the
  token's SHA-256 is in `wrangler.toml` (`ADMIN_TOKEN_SHA256`); to rotate, put a
  new hash there.
- Or from a terminal:
  `npx wrangler d1 execute gortsiqner-feedback --remote --command "SELECT * FROM feedback ORDER BY id DESC LIMIT 20"`

Preview a branch without touching stage: run the "Deploy stage" workflow by
hand on that branch; it deploys to `<branch>.gortsiqner-stage.pages.dev`.
