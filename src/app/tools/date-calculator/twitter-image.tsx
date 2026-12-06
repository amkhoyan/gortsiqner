import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "date-calculator | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("date-calculator");
}
