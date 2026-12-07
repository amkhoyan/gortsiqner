import { SettingsPage } from "@/components/redesign/settings";
import { FeedbackPage } from "@/components/redesign/feedback";
import { LegalDocument } from "@/components/legal/legal-document";
import Root, { type RootProps } from "./Root";

export type PageKind = "settings" | "feedback" | "privacy" | "terms";

export default function PageIsland({ kind, ...p }: RootProps & { kind: PageKind }) {
  return (
    <Root {...p} toaster>
      {kind === "settings" && <SettingsPage />}
      {kind === "feedback" && <FeedbackPage />}
      {(kind === "privacy" || kind === "terms") && <LegalDocument kind={kind} />}
    </Root>
  );
}
