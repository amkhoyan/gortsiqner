import { SiteHeader } from "@/components/redesign/site-header";
import { AppSidebar } from "@/components/redesign/app-sidebar";
import { ToolTitle } from "@/components/layout/tool-title";
import NavigationTracker from "@/components/NavigationTracker";
import { ToolReceipt } from "@/components/support/tool-receipt";
import { AdSlot } from "@/components/ads/ad-slot";
import s from "@/components/redesign/shell.module.css";

export default function ToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={s.frame}>
      <NavigationTracker />
      <SiteHeader variant="tool" />
      <div className={s.toolBody}>
        <AppSidebar variant="tool" />
        <main className={s.toolMain}>
          {/* Safety-net <h1> for tools that don't render ToolShell. */}
          <ToolTitle />
          {children}
          <ToolReceipt />
          {/* Below the tool, never inside its work area. */}
          <AdSlot placement="tool" />
        </main>
      </div>
    </div>
  );
}
