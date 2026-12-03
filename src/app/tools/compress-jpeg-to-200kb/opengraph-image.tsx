import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "compress-jpeg-to-200kb | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("compress-jpeg-to-200kb");
}
