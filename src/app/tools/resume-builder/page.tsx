import { generateToolMetadata } from "@/lib/metadata";
import ResumeBuilder from "@/components/ResumeBuilder";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/resume-builder");

export default function ResumeBuilderPage() {
  return (
    <>
      <ResumeBuilder />
      <ToolSeoContent slug="resume-builder" />
    </>
  );
}
