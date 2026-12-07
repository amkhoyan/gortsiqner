import { RedesignHome } from "@/components/redesign/home";
import Root, { type RootProps } from "./Root";

export default function HomeIsland(p: RootProps) {
  return (
    <Root {...p} toaster>
      <RedesignHome />
    </Root>
  );
}
