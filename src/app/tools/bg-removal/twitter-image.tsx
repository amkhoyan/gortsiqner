import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "bg-removal | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("bg-removal");
}
