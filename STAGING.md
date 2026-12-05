# Staging environment

| | Production | Staging |
|---|---|---|
| URL | https://gortsiqner.xyz | https://staging.gortsiqner.xyz |
| Deploys from | `main` | `staging` |
| Workflow | `deploy-pages.yml` | `deploy-staging.yml` |
| Hosted by | GitHub Pages of this repo | GitHub Pages of `amkhoyan/gortsiqner-staging` |
| Search engines | indexed, IndexNow pinged | `noindex` + `robots.txt: Disallow: /` |

Staging shows a **STAGING** ribbon in the bottom-left corner.

## Everyday use

```bash
git checkout staging
git merge main            # or commit your change here
git push origin staging   # builds and publishes staging.gortsiqner.xyz (~6 min)
```

When it looks right, merge `staging` into `main` and push to ship it.

## One-time setup

GitHub Pages serves one site per repository, so staging lives in a second
(public, empty) repository that this workflow publishes into.

1. **Create the repo**: github.com/new → name `gortsiqner-staging`, **Public**,
   no README.
2. **Create a token**: github.com/settings/personal-access-tokens/new
   (fine-grained) → Repository access: *Only select repositories* →
   `gortsiqner-staging` → Permissions → *Contents: Read and write* → Generate.
3. **Store the token**: in `amkhoyan/gortsiqner` → Settings → Secrets and
   variables → Actions → New repository secret → name `STAGING_DEPLOY_TOKEN`,
   paste the token.
4. **DNS**: in GoDaddy add a record: Type `CNAME`, Name `staging`,
   Value `amkhoyan.github.io`.
5. **First deploy**: Actions → *Deploy staging* → Run workflow (branch
   `staging`). It creates a `gh-pages` branch in `gortsiqner-staging`.
6. **Turn on Pages** in `gortsiqner-staging` → Settings → Pages → Source:
   *Deploy from a branch* → `gh-pages` / root. Custom domain should show
   `staging.gortsiqner.xyz`; tick *Enforce HTTPS* once the certificate is ready.

Until step 3 is done the staging workflow skips itself with a warning.
