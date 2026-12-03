import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "morse-code | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("morse-code");
}
