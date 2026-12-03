import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "image-converter | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("image-converter");
}
