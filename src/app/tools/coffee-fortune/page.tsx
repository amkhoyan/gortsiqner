import { generateToolMetadata } from "@/lib/metadata";
import CoffeeFortune from "@/components/coffee/CoffeeFortune";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/coffee-fortune");

export default function CoffeeFortunePage() {
  return (
    <>
      <CoffeeFortune />
      <ToolSeoContent slug="coffee-fortune" />
    </>
  );
}
