import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "system-prompt-builder | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("system-prompt-builder");
}
