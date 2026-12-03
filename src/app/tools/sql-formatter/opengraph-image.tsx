import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "sql-formatter | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("sql-formatter");
}
