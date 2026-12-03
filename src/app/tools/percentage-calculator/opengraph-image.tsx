import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "percentage-calculator | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("percentage-calculator");
}
