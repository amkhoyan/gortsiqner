import { RedesignHome } from "@/components/redesign/home";
import StructuredData from "@/components/StructuredData";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { findFirstTool } from "@/lib/search-utils";
import { STATIC_EXPORT } from "@/lib/build-target";

export const metadata: Metadata = {
  // Title/description/OG come from the root layout (Armenian); only the
  // canonical is page-specific.
  alternates: {
    canonical: "https://gortsiqner.xyz/",
  },
};

interface HomeProps {
  searchParams: Promise<{
    search?: string;
  }>;
}

export default async function Home({ searchParams }: HomeProps) {
  // Request-time search params don't exist in the static export (reading
  // them would make the page dynamic and fail the build).
  const params: { search?: string } = STATIC_EXPORT ? {} : await searchParams;

  // Legacy ?search= deep links redirect to the best-matching tool; anything
  // that doesn't match falls through to the landing page.
  if (params.search) {
    const firstTool = findFirstTool(params.search);
    if (firstTool) {
      redirect(firstTool.href);
    }
  }

  return (
    <>
      <StructuredData type="website" />
      <RedesignHome />
    </>
  );
}
