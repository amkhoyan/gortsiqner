import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "bg-removal | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("bg-removal");
}
