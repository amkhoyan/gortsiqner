import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "url-encoder | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("url-encoder");
}
