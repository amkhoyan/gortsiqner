import { generateToolMetadata } from "@/lib/metadata";
import WordGuess from "@/components/games/WordGuess";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/armenian-word-guess");

export default function WordGuessPage() {
  return (
    <>
      <WordGuess />
      <ToolSeoContent slug="armenian-word-guess" />
    </>
  );
}
