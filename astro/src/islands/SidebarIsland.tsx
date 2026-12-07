import { AppSidebar } from "@/components/redesign/app-sidebar";
import Root, { type RootProps } from "./Root";

export default function SidebarIsland(p: RootProps) {
  return (
    <Root {...p}>
      <AppSidebar variant="tool" />
    </Root>
  );
}
