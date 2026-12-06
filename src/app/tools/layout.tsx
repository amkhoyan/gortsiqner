import { SiteHeader } from "@/components/redesign/site-header";
import { ToolSidebar } from "@/components/redesign/tool-sidebar";
import { ToolTitle } from "@/components/layout/tool-title";
import NavigationTracker from "@/components/NavigationTracker";
import { ToolReceipt } from "@/components/support/tool-receipt";
import Footer from "@/components/layout/footer";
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
        <ToolSidebar />
        <main className={s.toolMain}>
          {/* Safety-net <h1> for tools that don't render ToolShell. */}
          <ToolTitle />
          {children}
          <ToolReceipt />
        </main>
      </div>
      <Footer />
    </div>
  );
}
