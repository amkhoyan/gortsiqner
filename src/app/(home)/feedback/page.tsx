import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";
import { AppSidebar } from "@/components/redesign/app-sidebar";
import { FeedbackPage } from "@/components/redesign/feedback";
import shell from "@/components/redesign/shell.module.css";

export const metadata: Metadata = {
  ...generatePageMetadata(
    "Կարծիք",
    "Հայտնեք սխալի մասին կամ առաջարկեք նոր գործիք։ Սա կայքի միակ ձևն է, որ տվյալներ է ուղարկում։",
    "/feedback"
  ),
  robots: { index: false, follow: true },
};

export default function Feedback() {
  return (
    <div className={shell.toolBody}>
      <AppSidebar variant="tool" />
      <div className={shell.toolMain}>
        <FeedbackPage />
      </div>
    </div>
  );
}
