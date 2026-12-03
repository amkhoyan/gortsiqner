import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "password-generator | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("password-generator");
}
