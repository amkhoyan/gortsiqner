import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "favicon-generator | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("favicon-generator");
}
