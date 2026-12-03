import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "color-correction | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("color-correction");
}
