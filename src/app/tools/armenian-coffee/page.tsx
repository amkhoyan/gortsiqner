import { generateToolMetadata } from "@/lib/metadata";
import ArmenianCoffee from "@/components/coffee/ArmenianCoffee";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/armenian-coffee");

export default function ArmenianCoffeePage() {
  return (
    <>
      <ArmenianCoffee />
      <ToolSeoContent slug="armenian-coffee" />
    </>
  );
}
