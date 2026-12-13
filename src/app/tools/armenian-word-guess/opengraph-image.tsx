import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "armenian-word-guess | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("armenian-word-guess");
}
