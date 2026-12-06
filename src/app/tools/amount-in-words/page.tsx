import { generateToolMetadata } from "@/lib/metadata";
import AmountInWords from "@/components/AmountInWords";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/amount-in-words");

export default function AmountInWordsPage() {
  return (
    <>
      <AmountInWords />
      <ToolSeoContent slug="amount-in-words" />
    </>
  );
}
