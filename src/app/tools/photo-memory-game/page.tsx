import { generateToolMetadata } from "@/lib/metadata";
import PhotoMemory from "@/components/games/PhotoMemory";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/photo-memory-game");

export default function PhotoMemoryPage() {
  return (
    <>
      <PhotoMemory />
      <ToolSeoContent slug="photo-memory-game" />
    </>
  );
}
