import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "color-palette | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("color-palette");
}
