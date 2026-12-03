import { generatePageMetadata } from "@/lib/metadata";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata = generatePageMetadata(
  "Գաղտնիության քաղաքականություն",
  "Ինչպես է «Գործիքներ»-ը վերաբերվում ձեր տվյալներին․ առանց հաշիվների, մշակում ձեր սարքում, ֆայլերը չեն վերբեռնվում։",
  "/privacy"
);

export default function PrivacyPage() {
  return <LegalDocument kind="privacy" />;
}
