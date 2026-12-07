import type { ReactNode } from "react";
import { ToolTitle } from "@/components/layout/tool-title";
import NavigationTracker from "@/components/NavigationTracker";
import { ToolReceipt } from "@/components/support/tool-receipt";
import Root, { type RootProps } from "./Root";

/** The tool area of src/app/tools/layout.tsx, as one island per tool. */
export default function ToolFrame({ children, ...p }: RootProps & { children: ReactNode }) {
  return (
    <Root {...p} toaster>
      <NavigationTracker />
      <ToolTitle />
      {children}
      <ToolReceipt />
    </Root>
  );
}
