import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "json-to-ts | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("json-to-ts");
}
