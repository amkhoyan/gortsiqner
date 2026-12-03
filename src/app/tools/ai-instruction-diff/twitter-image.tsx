import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "ai-instruction-diff | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("ai-instruction-diff");
}
