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
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BASE_PATH="${BASE_PATH:-}"
export INDEXABLE="${INDEXABLE:-0}"
OUT="${OUT:?set OUT to the output directory}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

tar -C "$ROOT" --exclude=./node_modules --exclude=./.next --exclude=./.git --exclude=./out -cf - . | tar -C "$WORK" -xf -
ln -s "$ROOT/node_modules" "$WORK/node_modules"
cd "$WORK"

# Server-only routes and features.
rm -rf src/middleware.ts "src/app/[locale]" src/app/coffee src/app/gh src/app/x \
  src/app/llms.txt src/app/llms-full.txt src/app/robots.ts src/app/sitemap.ts src/app/manifest.ts \
  src/app/blog \
  src/app/alternatives src/app/collections
find src/app -name 'opengraph-image.tsx' -delete -o -name 'twitter-image.tsx' -delete

# Request-time locale lookups become the default locale.
python3 - "$BASE_PATH" <<'PY'
import re, sys, pathlib
base = sys.argv[1]
def sub(path, pairs):
    p = pathlib.Path(path); s = p.read_text()
    for a, b in pairs:
        if a not in s: sys.exit(f"static-export: pattern not found in {path}: {a}")
        s = s.replace(a, b)
    p.write_text(s)
stub_cookies = '({ get: (_: string) => undefined as { value: string } | undefined })'
import os
layout = [("await headers()", "new Headers()"), ("(await cookies())", stub_cookies)]
if os.environ.get("INDEXABLE") != "1":
    layout.append(("  robots: {\n    index: true,\n    follow: true,", "  robots: {\n    index: false,\n    follow: false,"))
sub("src/app/layout.tsx", layout)
if os.environ.get("INDEXABLE") != "1":
    # Page-level metadata sets robots explicitly, which overrides the layout.
    for f in ["src/lib/metadata.ts", "src/lib/locale-metadata.ts"]:
        sub(f, [("index: true", "index: false"), ("follow: true", "follow: false")])
if os.environ.get("STAGE_LABEL"):
    # Visible ribbon so a staging build is never mistaken for production.
    label = os.environ["STAGE_LABEL"]
    sub("src/app/layout.tsx", [("      <body>\n", '      <body>\n        <div style={{position:"fixed",bottom:12,left:12,zIndex:9999,background:"#1a0b0b",color:"#ffc21a",font:"700 12px/1 ui-monospace,monospace",padding:"8px 12px",borderRadius:999,letterSpacing:1,pointerEvents:"none"}}>' + label + '</div>\n')])
sub("src/components/tool-seo/tool-seo-content.tsx", [("(await headers())", "new Headers()"), ("(await cookies())", stub_cookies)])
sub("src/lib/cluster-chrome.ts", [("await cookies()", stub_cookies)])
# Absolute public-asset URLs need the sub-path prefix.
for f in ["src/components/PDFTools.tsx", "src/components/pdf-preview.tsx", "src/lib/pdf/layout/index.ts",
          "src/lib/pdf/pdfjs-doc.ts", "src/lib/word/dictionary.ts", "src/lib/subtitles/jassub.ts",
          "src/lib/subtitles/rasterize.ts", "src/lib/media/gif-encode.ts", "src/app/tools/phone-mockups/page.tsx"]:
    p = pathlib.Path(f); s = p.read_text()
    s2 = re.sub(r'(["\'`])/(pdf\.worker|wordlist|jassub|gif\.worker|mockup_templates)', lambda m: m.group(1) + base + "/" + m.group(2), s)
    if base and s2 == s: sys.exit(f"static-export: no asset path rewritten in {f}")
    p.write_text(s2)
# Per-locale SEO blocks are fetched from this site.
if base:
    sub("src/components/tool-seo/seo-locale-switch.tsx", [('const SEO_DATA_BASE = "/seo-data";', f'const SEO_DATA_BASE = "{base}/seo-data";')])
# ffmpeg core is served from this site (public/ffmpeg, ~32 MB), not a CDN.
if base:
    sub("src/lib/media/ffmpeg.ts", [('const baseURL = "/ffmpeg";', f'const baseURL = "{base}/ffmpeg";')])
# No locale-prefixed pages exist in this build: switch language in place.
sub("src/components/language-switcher.tsx", [("              router.push(hrefFor(code));\n", ""),
    ("const searchParams = useSearchParams();", "const searchParams = null as URLSearchParams | null;")])
# Legacy ?search= redirect needs request-time search params.
sub("src/app/(home)/page.tsx", [("const params = await searchParams;", "void searchParams;\n  const params: { search?: string } = {};")])
# useSearchParams() needs a Suspense boundary under static export; read the
# query string directly instead (client-only component).
sub("src/components/InvoiceGenerator.tsx", [("const searchParams = useSearchParams();",
    "const [searchParams] = useState(() => new URLSearchParams(typeof window === \"undefined\" ? \"\" : window.location.search));")])
# Only Armenian pages exist here: hreflang/og alternates must not point at
# /en/… etc. URLs that would 404.
sub("src/lib/locales.ts", [
    ("  return {\n    \"x-default\": canonicalEn,\n    ...Object.fromEntries(\n      localeCodes.map((c) => [c, `${SITE_URL}${localePath(path, c)}`])\n    ),\n  };",
     "  return { \"x-default\": canonicalEn, [defaultLocale]: canonicalEn };"),
    ("  return LOCALES.filter((l) => l.code !== current).map((l) => l.ogLocale);", "  void current;\n  return [];"),
])
# Language switches in place here, so links never get a /<locale> prefix.
sub("src/lib/locales.ts", [("  if (locale === defaultLocale) return clean;\n", "  void locale;\n  return clean;\n")])
# Vercel Analytics posts to /_vercel/insights, which a static host doesn't serve.
sub("src/providers/providers.tsx", [("<Analytics />", "")])
# OCR engine, worker and language data are served from this site
# (public/tesseract), never a CDN. Prefix them with the sub-path.
if base:
    sub("src/components/ImageToText.tsx", [('workerPath: "/tesseract/', f'workerPath: "{base}/tesseract/'),
        ('corePath: "/tesseract/', f'corePath: "{base}/tesseract/'), ('langPath: "/tesseract/', f'langPath: "{base}/tesseract/')])
PY

# Static-export Next config (no headers/redirects; those need a server).
python3 - "$BASE_PATH" <<'PY'
import sys, pathlib
p = pathlib.Path("next.config.ts"); s = p.read_text()
start = s.index("  async headers()"); end = s.index("  productionBrowserSourceMaps")
base_line = f'  basePath: "{sys.argv[1]}",\n' if sys.argv[1] else ""
s = s[:start] + '  output: "export",\n' + base_line + '  trailingSlash: true,\n' + s[end:]
s = s.replace("  images: {", "  images: {\n    unoptimized: true,", 1)
p.write_text(s)
PY

# Pages are built in Armenian only; the tool "About" block for every other
# language goes to public/seo-data for SeoLocaleSwitch to fetch.
bun scripts/build-seo-data.ts public/seo-data
NEXT_TELEMETRY_DISABLED=1 npx next build --webpack
rm -rf "$OUT" && mkdir -p "$OUT" && cp -r out/. "$OUT/"
touch "$OUT/.nojekyll"

# Old or shared /<locale>/... links: the 404 page sends them to the real page.
python3 - "$OUT" "$ROOT/src/lib/locales.ts" "$BASE_PATH" <<'PY'
import re, sys, json
out, locales_ts, base = sys.argv[1], sys.argv[2], sys.argv[3]
codes = re.findall(r'code: "([^"]+)"', open(locales_ts).read())
js = ("<script>(function(){var c=%s,b=%s,p=location.pathname;"
      "if(b&&p.indexOf(b)===0)p=p.slice(b.length);var s=p.split('/');"
      "if(s.length>1&&c.indexOf(s[1])>-1){s.splice(1,1);var n=b+(s.join('/')||'/');"
      "location.replace(n+location.search+location.hash);}})();</script>") % (json.dumps(codes), json.dumps(base))
f = out + "/404.html"; h = open(f, encoding="utf-8").read()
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
PY
if [ -n "${CNAME:-}" ]; then echo "$CNAME" > "$OUT/CNAME"; fi
echo "static export written to $OUT"
