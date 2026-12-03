import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "roman-numeral | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("roman-numeral");
}
