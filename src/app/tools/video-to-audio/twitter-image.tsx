import { generateToolOgImage, ogSize, ogContentType } from "@/lib/og-image";

export const alt = "video-to-audio | Gortsikner";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return generateToolOgImage("video-to-audio");
}
