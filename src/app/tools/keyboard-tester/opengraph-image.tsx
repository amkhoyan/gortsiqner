import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "keyboard-tester | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("keyboard-tester");
}
