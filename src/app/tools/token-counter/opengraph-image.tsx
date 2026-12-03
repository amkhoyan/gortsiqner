import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "token-counter | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("token-counter");
}
