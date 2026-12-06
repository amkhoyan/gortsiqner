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
