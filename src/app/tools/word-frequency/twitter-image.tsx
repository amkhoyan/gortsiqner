import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "word-frequency | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("word-frequency");
}
