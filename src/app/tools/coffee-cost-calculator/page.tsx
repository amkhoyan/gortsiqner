import { generateToolMetadata } from "@/lib/metadata";
import CoffeeCost from "@/components/coffee/CoffeeCost";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/coffee-cost-calculator");

export default function CoffeeCostCalculatorPage() {
  return (
    <>
      <CoffeeCost />
      <ToolSeoContent slug="coffee-cost-calculator" />
    </>
  );
}
