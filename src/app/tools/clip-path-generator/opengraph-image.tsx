import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "clip-path-generator | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("clip-path-generator");
}
