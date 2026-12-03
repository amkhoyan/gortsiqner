import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "context-window | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("context-window");
}
