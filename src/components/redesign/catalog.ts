/**
 * Catalog view for the redesign (canvas "Gortsikner redesign", boards Main /
 * Tool / Mobile). The home page shows sections in this order, each with one
 * featured tool (a big card with a live preview) and four picks; "All" opens
 * the rest of the section. Two config categories (tests/games and learning)
 * share one section, as on the canvas.
 */

import {
  ImageIcon,
  FileIcon,
  SparklesIcon,
  TypeIcon,
  VideoIcon,
  Grid2X2Icon,
  SigmaIcon,
  PaletteIcon,
  CodeXmlIcon,
  LockIcon,
  TimerIcon,
  Gamepad2Icon,
  BriefcaseIcon,
  DumbbellIcon,
  BriefcaseBusinessIcon,
  CoffeeIcon,
  type LucideIcon,
} from "lucide-react";
import { tools, isHiddenVariant, type Tool } from "@/lib/tools-config";
import { synonymsFor } from "@/lib/tool-synonyms";

export interface SectionDef {
  /** Anchor id and colour key. */
  key: string;
  /** tools-config category ids folded into this section. */
  categories: string[];
  icon: LucideIcon;
  featured: string;
  picks: string[];
}

export const SECTIONS: SectionDef[] = [
  { key: "image", categories: ["imageTools"], icon: ImageIcon, featured: "image-compression", picks: ["bg-removal", "image-resizer", "image-converter", "crop-image"] },
  { key: "file", categories: ["fileTools"], icon: FileIcon, featured: "merge-pdf", picks: ["compress-pdf", "pdf-to-word", "sign-pdf", "jpg-to-pdf"] },
  { key: "ai", categories: ["aiTools"], icon: SparklesIcon, featured: "translator", picks: ["audio-transcriber", "text-summarizer", "token-counter", "pii-redactor"] },
  { key: "text", categories: ["textLanguage"], icon: TypeIcon, featured: "text-counter", picks: ["image-to-text", "text-to-speech", "text-case", "text-diff"] },
  { key: "media", categories: ["mediaTools"], icon: VideoIcon, featured: "video-to-audio", picks: ["compress-video", "screen-recorder", "gif-maker", "subtitle-studio"] },
  { key: "data", categories: ["dataTools"], icon: Grid2X2Icon, featured: "qr-generator", picks: ["barcode-generator", "json-csv", "base64", "qr-scanner"] },
  { key: "math", categories: ["mathFinance"], icon: SigmaIcon, featured: "percentage-calculator", picks: ["calculator", "unit-converter", "currency-converter", "loan-calculator"] },
  { key: "design", categories: ["designTools"], icon: PaletteIcon, featured: "color-converter", picks: ["color-palette", "css-gradient", "contrast-checker", "emoji-picker"] },
  { key: "dev", categories: ["devTools"], icon: CodeXmlIcon, featured: "json-formatter", picks: ["uuid-generator", "regex-tester", "unix-timestamp", "sql-formatter"] },
  { key: "security", categories: ["securityTools"], icon: LockIcon, featured: "password-generator", picks: ["password-strength", "hash-generator", "jwt-decoder", "text-encryption"] },
  { key: "productivity", categories: ["productivity"], icon: TimerIcon, featured: "pomodoro", picks: ["todo", "mind-map", "stopwatch", "world-clock"] },
  { key: "play", categories: ["testsGames", "schoolLearning"], icon: Gamepad2Icon, featured: "wheel-of-names", picks: ["periodic-table", "typing-test", "group-maker", "bingo-card-generator"] },
  { key: "business", categories: ["business"], icon: BriefcaseIcon, featured: "invoice", picks: ["expense-tracker"] },
  { key: "gym", categories: ["gym"], icon: DumbbellIcon, featured: "workout-tracker", picks: [] },
  { key: "career", categories: ["career"], icon: BriefcaseBusinessIcon, featured: "resume-builder", picks: [] },
  { key: "coffee", categories: ["coffee"], icon: CoffeeIcon, featured: "coffee-ratio-calculator", picks: ["armenian-coffee", "caffeine-tracker", "coffee-cost-calculator", "coffee-fortune"] },
];

export interface ToolEntry {
  slug: string;
  href: string;
  icon: Tool["icon"];
  categoryId: string;
  section: string;
  keywords?: string[];
}

const CATEGORY_SECTION = new Map<string, string>();
for (const s of SECTIONS) for (const c of s.categories) CATEGORY_SECTION.set(c, s.key);

/** Every catalog tool (hidden SEO variants excluded), in config order. */
export const TOOL_INDEX: ToolEntry[] = tools
  .slice()
  .sort((a, b) => a.order - b.order)
  .flatMap((c) =>
    c.items
      .filter((t) => !isHiddenVariant(t))
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((t) => {
        const slug = t.href.split("/").pop() as string;
        return {
          slug,
          href: t.href,
          icon: t.icon,
          categoryId: c.id,
          section: CATEGORY_SECTION.get(c.id) ?? "dev",
          keywords: synonymsFor(slug),
        };
      }),
  );

export const BY_SLUG = new Map(TOOL_INDEX.map((t) => [t.slug, t]));
export const BY_HREF = new Map(TOOL_INDEX.map((t) => [t.href, t]));
export const SECTION_BY_KEY = new Map(SECTIONS.map((s) => [s.key, s]));

export function sectionTools(key: string): ToolEntry[] {
  return TOOL_INDEX.filter((t) => t.section === key);
}

export function slugOfPath(path: string): string {
  return path.replace(/\/$/, "").split("/")[2] ?? "";
}

/** CSS custom properties for a section's colour pair (see redesign.css). */
export function tint(section: string): React.CSSProperties {
  return {
    "--tile-bg": `var(--rd-${section}-bg)`,
    "--tile-fg": `var(--rd-${section}-fg)`,
  } as React.CSSProperties;
}
