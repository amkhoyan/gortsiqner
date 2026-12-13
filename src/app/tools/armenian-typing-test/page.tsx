import { generateToolMetadata } from "@/lib/metadata";
import ArmenianTyping from "@/components/games/ArmenianTyping";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/armenian-typing-test");

export default function ArmenianTypingPage() {
  return (
    <>
      <ArmenianTyping />
      <ToolSeoContent slug="armenian-typing-test" />
    </>
  );
}
