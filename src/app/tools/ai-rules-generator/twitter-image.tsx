import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "ai-rules-generator | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("ai-rules-generator");
}
