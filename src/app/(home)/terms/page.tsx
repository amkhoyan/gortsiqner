import { generatePageMetadata } from "@/lib/metadata";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata = generatePageMetadata(
  "Օգտագործման պայմաններ",
  "«Գործիքներ»-ը անվճար, AGPL-3.0 լիցենզիայով ծրագիր է, որը տրամադրվում է «ինչպես կա»՝ առանց երաշխիքի։",
  "/terms"
);

export default function TermsPage() {
  return <LegalDocument kind="terms" />;
}
