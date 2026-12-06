import type { Metadata } from "next";
import { FeedbackAdmin } from "@/components/redesign/feedback-admin";
import shell from "@/components/redesign/shell.module.css";

export const metadata: Metadata = {
  title: "Feedback inbox",
  robots: { index: false, follow: false },
};

export default function FeedbackAdminPage() {
  return (
    <div className={shell.toolBody}>
      <div className={shell.toolMain}>
        <FeedbackAdmin />
      </div>
    </div>
  );
}
