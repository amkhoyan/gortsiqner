import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "http-status | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("http-status");
}
