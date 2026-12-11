import { generateToolMetadata } from "@/lib/metadata";
import TruthOrDare from "@/components/games/TruthOrDare";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/truth-or-dare");

export default function TruthOrDarePage() {
  return (
    <>
      <TruthOrDare />
      <ToolSeoContent slug="truth-or-dare" />
    </>
  );
}
