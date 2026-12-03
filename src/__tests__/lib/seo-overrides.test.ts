import { describe, it, expect } from "vitest";
import { generateToolMetadata } from "@/lib/metadata";
import { generateLocalizedToolMetadata } from "@/lib/locale-metadata";
import hy from "../../../messages/hy.json";
import { seoOverrides, getSeoOverride } from "@/lib/seo-overrides";
import { findToolByHref } from "@/lib/tools-config";

describe("seo-overrides", () => {
  it("applies the override title and description to the English tool metadata", async () => {
    const o = seoOverrides["ascii-art"];
    const m = await generateLocalizedToolMetadata("ascii-art", "en");
    expect(m.title).toBe(o.title);
    expect(m.description).toBe(o.description);
    expect(m.openGraph?.title).toBe(o.title);
    expect(m.openGraph?.description).toBe(o.description);
    expect(m.twitter?.title).toBe(o.title);
    expect(m.twitter?.description).toBe(o.description);
  });

  it("gives unprefixed (Armenian) tool pages Armenian metadata, never the English override", () => {
    const m = generateToolMetadata("/tools/ascii-art");
    const name = (hy.ToolsConfig.tools as Record<string, { name: string }>)["ascii-art"].name;
    expect(m.title).toBe(`${name} — անվճար առցանց գործիք`);
    expect(m.title).not.toBe(seoOverrides["ascii-art"].title);
    expect(m.openGraph?.locale).toBe("hy_AM");
  });

  it("keeps the templated title for a slug without an override", async () => {
    const slug = "json-formatter";
    expect(getSeoOverride(slug)).toBeUndefined();
    const tool = findToolByHref(`/tools/${slug}`);
    expect(tool).not.toBeNull();
    const m = await generateLocalizedToolMetadata(slug, "en");
    expect(m.title).toBe(tool!.name);
  });

  it("does not resolve inherited object keys as overrides", () => {
    expect(getSeoOverride("constructor")).toBeUndefined();
  });

  it("keeps every override within length limits and on a real tool", () => {
    for (const [slug, o] of Object.entries(seoOverrides)) {
      expect(findToolByHref(`/tools/${slug}`), slug).not.toBeNull();
      if (o.title) expect(o.title.length, slug).toBeLessThanOrEqual(60);
      if (o.description)
        expect(o.description.length, slug).toBeLessThanOrEqual(155);
    }
  });
});
