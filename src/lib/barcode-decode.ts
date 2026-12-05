/**
 * Barcode decoding via the browser's built-in BarcodeDetector API
 * (Chrome/Edge on Android, ChromeOS and macOS; Samsung Internet; Opera).
 * Firefox and desktop Safari don't ship it — callers must check
 * `isBarcodeDetectorSupported()` and tell the user instead of guessing.
 */

interface DetectedBarcode {
  rawValue: string;
  format: string;
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource | ImageBitmap | ImageData): Promise<DetectedBarcode[]>;
}
interface BarcodeDetectorCtor {
  new (opts?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

/** BarcodeDetector format → the type names the scanner UI validates against. */
const FORMAT_NAMES: Record<string, string> = {
  ean_13: "EAN13",
  ean_8: "EAN8",
  upc_a: "UPC",
  upc_e: "UPC",
  code_128: "CODE128",
  code_39: "CODE39",
  code_93: "CODE93",
  itf: "ITF",
  codabar: "codabar",
  qr_code: "QR",
  data_matrix: "DataMatrix",
  pdf417: "PDF417",
  aztec: "Aztec",
};

function getCtor(): BarcodeDetectorCtor | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector ?? null;
}

export function isBarcodeDetectorSupported(): boolean {
  return getCtor() !== null;
}

let detectorPromise: Promise<BarcodeDetectorLike> | null = null;

function getDetector(): Promise<BarcodeDetectorLike> {
  const Ctor = getCtor();
  if (!Ctor) return Promise.reject(new Error("barcode-detector-unsupported"));
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const supported = (await Ctor.getSupportedFormats?.()) ?? [];
      const wanted = supported.filter((f) => f in FORMAT_NAMES);
      return new Ctor(wanted.length ? { formats: wanted } : undefined);
    })();
  }
  return detectorPromise;
}

export interface BarcodeResult {
  data: string;
  type: string;
}

/** Detect the first barcode in an image/video/canvas. Null when none is found. */
export async function detectBarcode(
  source: CanvasImageSource | ImageBitmap,
): Promise<BarcodeResult | null> {
  const detector = await getDetector();
  const found = await detector.detect(source);
  const first = found.find((b) => b.rawValue);
  if (!first) return null;
  return { data: first.rawValue, type: FORMAT_NAMES[first.format] ?? first.format };
}

export async function detectBarcodeInFile(file: File): Promise<BarcodeResult | null> {
  const bitmap = await createImageBitmap(file);
  try {
    return await detectBarcode(bitmap);
  } finally {
    bitmap.close?.();
  }
}
