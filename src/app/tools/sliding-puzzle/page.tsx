import { generateToolMetadata } from "@/lib/metadata";
import SlidingPuzzle from "@/components/games/SlidingPuzzle";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/sliding-puzzle");

export default function SlidingPuzzlePage() {
  return (
    <>
      <SlidingPuzzle />
      <ToolSeoContent slug="sliding-puzzle" />
    </>
  );
}
