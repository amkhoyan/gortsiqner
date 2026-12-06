/**
 * Copy the tesseract.js worker, ALL tesseract.js-core engine files and the
 * language traineddata out of node_modules into public/tesseract/ so the OCR
 * tool is fully self-hosted: nothing is fetched from a third-party CDN.
 *
 * Language data comes from the @tesseract.js-data/<lang> packages (the same
 * files tesseract.js would otherwise pull from jsDelivr). We ship the
 * "4.0.0_best_int" LSTM-only variant, which is what tesseract.js requests for
 * the default OEM. Files land in public/tesseract/lang/<lang>.traineddata.gz.
 * Keep LANGS in sync with languageOptions in src/components/ImageToText.tsx.
 *
 * We copy every file in tesseract.js-core (all SIMD / relaxedsimd / lstm
 * variants) because the engine selects a variant at runtime based on the
 * browser's WASM feature support (e.g. tesseract-core-relaxedsimd-lstm.wasm.js
 * on modern Chrome). Copying only a subset breaks OCR on browsers that pick a
 * variant we didn't ship.
 *
 * Wired into package.json via the "copy-assets" (postinstall / prebuild) script.
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "tesseract");
const coreDir = path.join(root, "node_modules", "tesseract.js-core");
const langOutDir = path.join(outDir, "lang");
const LANGS = ["eng", "hye", "rus", "spa", "fra", "deu", "ara"];
const workerSrc = path.join(
  root,
  "node_modules",
  "tesseract.js",
  "dist",
  "worker.min.js"
);

function main() {
  if (!fs.existsSync(coreDir)) {
    console.warn("[copy-tesseract] tesseract.js-core not installed; skipping.");
    return;
  }
  fs.mkdirSync(outDir, { recursive: true });

  let copied = 0;

  // Copy every engine file (all wasm + loader variants).
  for (const file of fs.readdirSync(coreDir)) {
    if (
      file.endsWith(".wasm") ||
      file.endsWith(".wasm.js") ||
      file.startsWith("tesseract-core")
    ) {
      fs.copyFileSync(path.join(coreDir, file), path.join(outDir, file));
      copied++;
    }
  }

  // The worker script (loaded via workerPath).
  if (fs.existsSync(workerSrc)) {
    fs.copyFileSync(workerSrc, path.join(outDir, "worker.min.js"));
    copied++;
  }

  // Language traineddata (gzipped; tesseract.js detects and inflates it).
  fs.mkdirSync(langOutDir, { recursive: true });
  const missing = [];
  for (const lang of LANGS) {
    const src = path.join(
      root,
      "node_modules",
      "@tesseract.js-data",
      lang,
      "4.0.0_best_int",
      `${lang}.traineddata.gz`
    );
    if (!fs.existsSync(src)) {
      missing.push(lang);
      continue;
    }
    fs.copyFileSync(src, path.join(langOutDir, `${lang}.traineddata.gz`));
    copied++;
  }
  if (missing.length) {
    console.error(
      `[copy-tesseract] missing language data for: ${missing.join(", ")}. ` +
        "Add @tesseract.js-data/<lang> to devDependencies."
    );
    process.exitCode = 1;
  }

  console.log(`[copy-tesseract] copied ${copied} file(s) to public/tesseract/`);
}

main();
