import { generateToolMetadata } from "@/lib/metadata";
import GifCollage from "@/components/GifCollage";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/gif-collage");

export default function GifCollagePage() {
  return (
    <>
      <GifCollage />
      <ToolSeoContent slug="gif-collage" />
    </>
  );
}
