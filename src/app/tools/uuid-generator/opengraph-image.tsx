import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "uuid-generator | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("uuid-generator");
}
