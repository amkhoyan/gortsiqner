import { notFound } from "next/navigation";
import { defaultLocale, isLocale } from "@/lib/locales";
import Settings from "@/app/(home)/settings/page";

export { metadata } from "@/app/(home)/settings/page";

export default async function LocaleSettings({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === defaultLocale) notFound();
  return <Settings />;
}
