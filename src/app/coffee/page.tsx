import { redirect } from "next/navigation";
import { generatePageMetadata } from "@/lib/metadata";
import { BMC_URL } from "@/lib/monetization";

export const metadata = generatePageMetadata(
  "Buy Me a Coffee",
  "Support Gortsikner by buying me a coffee and help keep these tools free.",
  "/coffee"
);

// Server build only (the static export drops this route). Goes to this fork's
// Buy Me a Coffee page, or home until a username is set.
export default function Page() {
  return redirect(BMC_URL || "/");
}
