import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "amount-in-words | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("amount-in-words");
}
