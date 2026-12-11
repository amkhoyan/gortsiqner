import { generateToolMetadata } from "@/lib/metadata";
import WordExplainGame from "@/components/games/WordExplainGame";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/word-explain-game");

export default function WordExplainGamePage() {
  return (
    <>
      <WordExplainGame />
      <ToolSeoContent slug="word-explain-game" />
    </>
  );
}
