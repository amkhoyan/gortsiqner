import { generateToolMetadata } from "@/lib/metadata";
import DiceKit from "@/components/games/DiceKit";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/dice-coin-wheel");

export default function DiceKitPage() {
  return (
    <>
      <DiceKit />
      <ToolSeoContent slug="dice-coin-wheel" />
    </>
  );
}
