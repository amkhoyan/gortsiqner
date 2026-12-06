import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";
import { AppSidebar } from "@/components/redesign/app-sidebar";
import { SettingsPage } from "@/components/redesign/settings";
import shell from "@/components/redesign/shell.module.css";

export const metadata: Metadata = {
  ...generatePageMetadata(
    "Կարգավորումներ",
    "Թեմա, լեզու, ընտրյալներ, պահուստային պատճեն և տեղական տվյալներ։ Ամեն ինչ պահվում է միայն ձեր բրաուզերում։",
    "/settings"
  ),
  robots: { index: false, follow: true },
};

export default function Settings() {
  return (
    <div className={shell.toolBody}>
      <AppSidebar variant="tool" />
      <div className={shell.toolMain}>
        <SettingsPage />
      </div>
    </div>
  );
}
