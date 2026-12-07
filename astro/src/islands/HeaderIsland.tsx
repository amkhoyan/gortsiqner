import { SiteHeader } from "@/components/redesign/site-header";
import Root, { type RootProps } from "./Root";

export default function HeaderIsland(p: RootProps & { variant: "home" | "tool" }) {
  return (
    <Root {...p}>
      <SiteHeader variant={p.variant} />
    </Root>
  );
}
