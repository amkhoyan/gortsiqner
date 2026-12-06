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

## One-time setup

1. **Cloudflare account**: sign in (or sign up, free) at dash.cloudflare.com.
   The **Account ID** is on the right of *Workers & Pages* → *Overview*
   (or in the URL: `dash.cloudflare.com/<account id>/...`).
2. **API token**: dash.cloudflare.com/profile/api-tokens → *Create Token* →
   *Create Custom Token* → name `gortsiqner-stage deploy` → Permissions:
   *Account* · *Cloudflare Pages* · *Edit* → Account Resources: your account →
   *Continue to summary* → *Create Token*. Copy it (shown once).
3. **GitHub secrets**: github.com/amkhoyan/gortsiqner/settings/secrets/actions
   → *New repository secret* twice: `CLOUDFLARE_API_TOKEN` (the token) and
   `CLOUDFLARE_ACCOUNT_ID` (the account ID).
4. **First deploy**: Actions → *Deploy stage* → *Run workflow* (branch
   `stage`). It creates the `gortsiqner-stage` Pages project and uploads the site
   to `https://gortsiqner-stage.pages.dev`.
5. **Custom domain**: Cloudflare → *Workers & Pages* → `gortsiqner-stage` →
   *Custom domains* → *Set up a custom domain* → `stage.gortsiqner.xyz`. It
   shows the CNAME target to use (normally `gortsiqner-stage.pages.dev`).
6. **DNS at GoDaddy**: add a record: Type `CNAME`, Name `stage`, Value the
   target from step 5. Cloudflare issues the HTTPS certificate within minutes.

Until step 3 is done the stage workflow skips itself with a warning.
