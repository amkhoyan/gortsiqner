import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "habit-tracker | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("habit-tracker");
}
