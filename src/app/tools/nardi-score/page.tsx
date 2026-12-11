import { generateToolMetadata } from "@/lib/metadata";
import NardiScore from "@/components/games/NardiScore";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/nardi-score");

export default function NardiScorePage() {
  return (
    <>
      <NardiScore />
      <ToolSeoContent slug="nardi-score" />
    </>
  );
}
