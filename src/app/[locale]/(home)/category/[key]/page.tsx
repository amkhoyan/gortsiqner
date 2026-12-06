import { notFound } from "next/navigation";
import { defaultLocale, isLocale } from "@/lib/locales";
import CategoryPage from "@/app/(home)/category/[key]/page";

export { generateMetadata } from "@/app/(home)/category/[key]/page";

export default async function LocaleCategoryPage({
  params,
}: {
  params: Promise<{ locale: string; key: string }>;
}) {
  const { locale, key } = await params;
  if (!isLocale(locale) || locale === defaultLocale) notFound();
  return <CategoryPage params={Promise.resolve({ key })} />;
}
