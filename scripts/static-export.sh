#!/usr/bin/env bash
# Builds a STATIC test copy of Gortsikner for plain static hosting (e.g. GitHub
# Pages under a sub-path). The real app is server-rendered; this build trades
# some features for zero-server hosting:
#   - Armenian (default locale) pages only; other languages switch client-side
#     on the same page, but /en/... style URLs are not generated
#   - no blog, middleware, redirects, llms.txt or per-tool OG images
#   - no /alternatives or /collections (long-form English-only editorial;
#     nothing else links to them)
#   - pages are marked noindex (testing deploy)
#
# Usage: OUT=/path/to/out [BASE_PATH=/sub/path] [CNAME=example.com] [INDEXABLE=1] scripts/static-export.sh
#   BASE_PATH  empty (default) for a site at the domain root
#   CNAME      writes a CNAME file for GitHub Pages custom domains
#   INDEXABLE  set to 1 to let search engines index the site
#   STAGE_LABEL  optional text for a fixed corner ribbon (e.g. STAGING)
#   FFMPEG_BASE_URL  optional URL to load ffmpeg core from (its /ffmpeg folder is then left out)
#
# How it works: the app's code branches on build-time constants
# (src/lib/build-target.ts, next.config.ts) instead of being patched here, so
# this script only (1) removes server-only routes from a scratch copy, (2) sets
# NEXT_PUBLIC_* flags, (3) runs next build, and (4) adds the 404 redirect,
# sitemap and robots.txt. The "Static export" CI workflow runs it on every
# push, so a change that breaks this build fails CI, not the deploy.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BASE_PATH="${BASE_PATH:-}"
export INDEXABLE="${INDEXABLE:-0}"
OUT="${OUT:?set OUT to the output directory}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# Build-time switches read by next.config.ts and src/lib/build-target.ts.
export NEXT_PUBLIC_STATIC_EXPORT=1
export NEXT_PUBLIC_BASE_PATH="$BASE_PATH"
export NEXT_PUBLIC_INDEXABLE="$INDEXABLE"
export NEXT_PUBLIC_STAGE_LABEL="${STAGE_LABEL:-}"
export NEXT_PUBLIC_FFMPEG_BASE_URL="${FFMPEG_BASE_URL:-}"

tar -C "$ROOT" --exclude=./node_modules --exclude=./.next --exclude=./.git --exclude=./out -cf - . | tar -C "$WORK" -xf -
ln -s "$ROOT/node_modules" "$WORK/node_modules"
cd "$WORK"

# Server-only routes and features: they need a request (middleware, dynamic
# routes, route handlers) or are left out of this build on purpose. A path in
# this list that no longer exists is an error, so the list stays accurate.
SERVER_ONLY=(
  src/middleware.ts "src/app/[locale]" src/app/coffee src/app/gh src/app/x
  src/app/llms.txt src/app/llms-full.txt src/app/ads.txt src/app/robots.ts src/app/sitemap.ts src/app/manifest.ts
  src/app/blog src/app/alternatives src/app/collections
)
for p in "${SERVER_ONLY[@]}"; do
  if [ ! -e "$p" ]; then
    echo "static-export: $p no longer exists; update SERVER_ONLY in $0" >&2
    exit 1
  fi
  rm -rf "$p"
done
find src/app \( -name 'opengraph-image.tsx' -o -name 'twitter-image.tsx' \) -delete

# Pages are built in Armenian only; the tool "About" block for every other
# language goes to public/seo-data for SeoLocaleSwitch to fetch.
bun scripts/build-seo-data.ts public/seo-data
NEXT_TELEMETRY_DISABLED=1 npx next build --webpack
rm -rf "$OUT" && mkdir -p "$OUT" && cp -r out/. "$OUT/"
if [ -n "${FFMPEG_BASE_URL:-}" ]; then rm -rf "$OUT/ffmpeg"; fi
touch "$OUT/.nojekyll"

# Old or shared /<locale>/... links: the 404 page sends them to the real page.
python3 - "$OUT" "$ROOT/src/lib/locales.ts" "$BASE_PATH" <<'PY'
import re, sys, json
out, locales_ts, base = sys.argv[1], sys.argv[2], sys.argv[3]
codes = re.findall(r'code: "([^"]+)"', open(locales_ts).read())
if not codes: sys.exit("static-export: no locale codes found in " + locales_ts)
js = ("<script>(function(){var c=%s,b=%s,p=location.pathname;"
      "if(b&&p.indexOf(b)===0)p=p.slice(b.length);var s=p.split('/');"
      "if(s.length>1&&c.indexOf(s[1])>-1){s.splice(1,1);var n=b+(s.join('/')||'/');"
      "location.replace(n+location.search+location.hash);}})();</script>") % (json.dumps(codes), json.dumps(base))
f = out + "/404.html"; h = open(f, encoding="utf-8").read()
if "<head>" not in h: sys.exit("static-export: no <head> in 404.html")
open(f, "w", encoding="utf-8").write(h.replace("<head>", "<head>" + js, 1))
print("404 redirect for", len(codes), "locale prefixes")
PY

# robots.txt + sitemap.xml from the pages actually exported.
SITE="https://${CNAME:-gortsiqner.xyz}${BASE_PATH}"
python3 - "$OUT" "$SITE" <<'PY'
import os, sys, datetime
out, site = sys.argv[1], sys.argv[2].rstrip("/")
today = datetime.date.today().isoformat()
skip = {"404", "_not-found", "_next"}
urls = []
for d, dirs, files in os.walk(out):
    rel = os.path.relpath(d, out)
    if rel.split(os.sep)[0] in skip: dirs[:] = []; continue
    if "index.html" in files:
        path = "/" if rel == "." else "/" + rel.replace(os.sep, "/") + "/"
        html = open(os.path.join(d, "index.html"), encoding="utf-8").read(20000)
        if 'name="robots" content="noindex' in html: continue
        urls.append(path)
def prio(p): return "1.0" if p == "/" else "0.8" if p.startswith("/tools/") else "0.5"
urls.sort(key=lambda p: (p != "/", not p.startswith("/tools/"), p))
with open(os.path.join(out, "sitemap.xml"), "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for p in urls:
        f.write(f"  <url><loc>{site}{p}</loc><lastmod>{today}</lastmod><priority>{prio(p)}</priority></url>\n")
    f.write("</urlset>\n")
indexable = os.environ.get("INDEXABLE") == "1"
with open(os.path.join(out, "robots.txt"), "w") as f:
    f.write("User-agent: *\n" + ("Allow: /\n" if indexable else "Disallow: /\n") + f"\nSitemap: {site}/sitemap.xml\n")
print(f"sitemap: {len(urls)} urls")
if indexable and len(urls) < 50:
    sys.exit(f"static-export: only {len(urls)} indexable pages; expected the tool pages")
PY
if [ -n "${CNAME:-}" ]; then echo "$CNAME" > "$OUT/CNAME"; fi

# ads.txt from the AdSense publisher id in src/lib/monetization.ts (the server
# build serves the same text from src/app/ads.txt/route.ts).
python3 - "$OUT" "$ROOT/src/lib/monetization.ts" <<'PY'
import re, sys
out, src = sys.argv[1], open(sys.argv[2], encoding="utf-8").read()
m = re.search(r'export const ADSENSE_CLIENT = "([^"]*)"', src)
if not m: sys.exit("static-export: ADSENSE_CLIENT not found in monetization.ts")
pub = m.group(1)
line = (f"google.com, {pub[3:]}, DIRECT, f08c47fec0942fa0\n" if re.fullmatch(r"ca-pub-\d{16}", pub)
        else "# No authorized ad sellers yet.\n")
open(out + "/ads.txt", "w").write(line)
print("ads.txt:", line.strip())
PY

# The home page's robots meta must match INDEXABLE (production indexable,
# staging/tests not).
if [ "$INDEXABLE" = "1" ]; then
  if grep -q 'name="robots" content="noindex' "$OUT/index.html"; then
    echo "static-export: INDEXABLE=1 but index.html is noindex" >&2; exit 1
  fi
elif ! grep -q 'name="robots" content="noindex' "$OUT/index.html"; then
  echo "static-export: INDEXABLE=0 but index.html is indexable" >&2; exit 1
fi
echo "static export written to $OUT"
