import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "mcp-config | Pghpegh";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("mcp-config");
}
