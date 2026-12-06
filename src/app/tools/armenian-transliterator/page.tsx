import { generateToolMetadata } from "@/lib/metadata";
import ArmenianTransliterator from "@/components/ArmenianTransliterator";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/armenian-transliterator");

export default function ArmenianTransliteratorPage() {
  return (
    <>
      <ArmenianTransliterator />
      <ToolSeoContent slug="armenian-transliterator" />
    </>
  );
}
