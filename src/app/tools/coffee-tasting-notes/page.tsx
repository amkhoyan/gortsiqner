import { generateToolMetadata } from "@/lib/metadata";
import CoffeeTasting from "@/components/coffee/CoffeeTasting";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/coffee-tasting-notes");

export default function CoffeeTastingNotesPage() {
  return (
    <>
      <CoffeeTasting />
      <ToolSeoContent slug="coffee-tasting-notes" />
    </>
  );
}
