import { generateToolMetadata } from "@/lib/metadata";
import CaffeineTracker from "@/components/coffee/CaffeineTracker";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/caffeine-tracker");

export default function CaffeineTrackerPage() {
  return (
    <>
      <CaffeineTracker />
      <ToolSeoContent slug="caffeine-tracker" />
    </>
  );
}
