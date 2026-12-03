import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "zero-shot-classifier | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("zero-shot-classifier");
}
