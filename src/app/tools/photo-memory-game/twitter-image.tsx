import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "photo-memory-game | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("photo-memory-game");
}
