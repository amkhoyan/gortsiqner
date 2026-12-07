import { generateToolMetadata } from "@/lib/metadata";
import PhoneMockups from "@/components/PhoneMockups";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";
import { loadGroups } from "@/lib/mockup-groups";

export const metadata = generateToolMetadata("/tools/phone-mockups");

export default async function PhoneMockupsPage() {
  const groups = await loadGroups();
  return (
    <>
      <PhoneMockups groups={groups} />
      <ToolSeoContent slug="phone-mockups" />
    </>
  );
}
