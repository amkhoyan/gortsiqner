import { generateToolMetadata } from "@/lib/metadata";
import CoffeeRatio from "@/components/coffee/CoffeeRatio";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/coffee-ratio-calculator");

export default function CoffeeRatioCalculatorPage() {
  return (
    <>
      <CoffeeRatio />
      <ToolSeoContent slug="coffee-ratio-calculator" />
    </>
  );
}
