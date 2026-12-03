"use client";

import { useTranslations } from "next-intl";

/**
 * Translation for UI strings that are still hardcoded in English inside a
 * component. Looks the English text up in the `Literal` namespace (keyed by a
 * slug of the text) and falls back to the English itself, so a locale without
 * an entry renders exactly what it did before.
 */
export function literalKey(text: string): string {
  return text.replace(/\*/g, " star ").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 90) || "_";
}

export function useLiteral(): (text: string) => string {
  const t = useTranslations("Literal");
  return (text: string) => {
    const key = literalKey(text) as never;
    return t.has(key) ? (t(key) as string) : text;
  };
}
