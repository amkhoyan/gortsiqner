import { SectionPage } from "@/components/redesign/section-page";
import Root, { type RootProps } from "./Root";

export default function SectionIsland(p: RootProps & { sectionKey: string }) {
  return (
    <Root {...p}>
      <SectionPage sectionKey={p.sectionKey} />
    </Root>
  );
}
