import { generateToolMetadata } from "@/lib/metadata";
import ImageEditor from "@/components/ImageEditor";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/image-editor");

export default function ImageEditorPage() {
  return (
    <>
      <ImageEditor />
      <ToolSeoContent slug="image-editor" />
    </>
  );
}
