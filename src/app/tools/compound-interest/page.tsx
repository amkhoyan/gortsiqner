import { generateToolMetadata } from "@/lib/metadata";
import CompoundInterestCalculator from "@/components/CompoundInterestCalculator";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/compound-interest");

export default function CompoundInterestCalculatorPage() {
  return (
    <>
      <CompoundInterestCalculator />
      <ToolSeoContent slug="compound-interest" />
    </>
  );
}
