import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "watermark-pdf | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("watermark-pdf");
}
