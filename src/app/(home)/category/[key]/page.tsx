import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { generatePageMetadata } from "@/lib/metadata";
import { AppSidebar } from "@/components/redesign/app-sidebar";
import { SectionPage } from "@/components/redesign/section-page";
import { SECTIONS, SECTION_BY_KEY, sectionTools } from "@/components/redesign/catalog";
import { SECTION_NAMES_HY } from "@/components/redesign/strings";
import shell from "@/components/redesign/shell.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return SECTIONS.map((s) => ({ key: s.key }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  if (!SECTION_BY_KEY.has(key)) return {};
  const name = SECTION_NAMES_HY[key] ?? key;
  return generatePageMetadata(
    `${name}՝ ${sectionTools(key).length} անվճար գործիք`,
    `«${name}» բաժնի բոլոր գործիքները։ Աշխատում են ձեր բրաուզերում, ֆայլերը չեն վերբեռնվում։`,
    `/category/${key}`
  );
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  if (!SECTION_BY_KEY.has(key)) notFound();
  return (
    <div className={shell.toolBody}>
      <AppSidebar variant="tool" />
      <div className={shell.toolMain}>
        <SectionPage sectionKey={key} />
      </div>
    </div>
  );
}
