import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "coffee-ratio-calculator | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("coffee-ratio-calculator");
}
