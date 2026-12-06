import { generateToolMetadata } from "@/lib/metadata";
import DateCalculator from "@/components/DateCalculator";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/date-calculator");

export default function DateCalculatorPage() {
  return (
    <>
      <DateCalculator />
      <ToolSeoContent slug="date-calculator" />
    </>
  );
}
