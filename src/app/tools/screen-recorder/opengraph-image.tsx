import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "screen-recorder | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("screen-recorder");
}
