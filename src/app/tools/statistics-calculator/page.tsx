import { generateToolMetadata } from "@/lib/metadata";
import StatisticsCalculator from "@/components/StatisticsCalculator";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/statistics-calculator");

export default function StatisticsCalculatorPage() {
  return (
    <>
      <StatisticsCalculator />
      <ToolSeoContent slug="statistics-calculator" />
    </>
  );
}
