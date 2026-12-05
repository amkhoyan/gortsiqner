#!/usr/bin/env python3
"""Build messages/hy.json = en.json overlaid with the Armenian translations in
messages/hy/ (core.json + tools-*.tsv). Untranslated keys fall back to English,
so the app never hits a missing-message error while translation is ongoing.

Run: python3 scripts/build-hy-messages.py
"""
import glob, json, os, sys

root = os.path.join(os.path.dirname(__file__), "..", "messages")
en = json.load(open(os.path.join(root, "en.json"), encoding="utf-8"))

def deep_merge(base, over):
    for k, v in over.items():
        if isinstance(v, dict) and isinstance(base.get(k), dict):
            deep_merge(base[k], v)
        else:
            base[k] = v

out = json.loads(json.dumps(en))
for f in sorted(glob.glob(os.path.join(root, "hy", "*.json"))):
    deep_merge(out, json.load(open(f, encoding="utf-8")))

tools = out["ToolsConfig"]["tools"]
for f in sorted(glob.glob(os.path.join(root, "hy", "tools-*.tsv"))):
    for n, line in enumerate(open(f, encoding="utf-8"), 1):
        line = line.rstrip("\n")
        if not line:
            continue
        slug, name, desc = line.split("\t")
        if slug not in tools:
            sys.exit(f"{f}:{n}: unknown tool slug {slug}")
        tools[slug]["name"], tools[slug]["description"] = name, desc

# Every remaining English brand mention becomes the Armenian wordmark.
text = json.dumps(out, ensure_ascii=False, indent=2).replace("Gortsikner", "Գործիքներ")
open(os.path.join(root, "hy.json"), "w", encoding="utf-8").write(text + "\n")
print("wrote messages/hy.json")

# Armglish is derived from the Armenian bundle just written.
import subprocess
subprocess.run(["bun", "scripts/build-armglish.ts"], cwd=os.path.join(os.path.dirname(__file__), ".."), check=True)
