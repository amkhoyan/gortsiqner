import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "dice-coin-wheel | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("dice-coin-wheel");
}
