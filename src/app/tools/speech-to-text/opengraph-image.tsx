import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "speech-to-text | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("speech-to-text");
}
