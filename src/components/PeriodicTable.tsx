"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search, X, FlaskConical, Atom } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isotopesOf, type Isotope } from "@/lib/chem/isotopes";
import { findReactions, reactions, type Reaction } from "@/lib/chem/reactions";
import { useTranslations } from "next-intl";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import {
  elements,
  categoryOrder,
  categoryStyles,
  categorySwatch,
  type ChemElement,
  type ElementCategory,
} from "@/lib/periodic-table-data";

const MAX_PICK = 4;
const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻",
};
const sup = (n: number | string) => String(n).replace(/[0-9-]/g, (d) => SUPERSCRIPT[d]);
/** Year units past giga-years are shown as powers of ten of years. */
const BIG_YEARS: Record<string, number> = { Ty: 12, Py: 15, Ey: 18, Zy: 21, Yy: 24 };

function trimNumber(v: number): string {
  if (v >= 100) return String(Math.round(v * 10) / 10);
  return String(Number(v.toPrecision(4)));
}

export default function PeriodicTable() {
  const t = useTranslations("Tools.PeriodicTable");
  const tc = useTranslations("ToolsConfig");
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<ElementCategory | null>(
    null,
  );
  const [selected, setSelected] = useState<ChemElement | null>(null);
  const [combineMode, setCombineMode] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const found = useMemo(() => findReactions(picked), [picked]);
  // In combine mode, tiles that cannot be added to the current pick (no listed
  // reaction uses them together) are dimmed.
  const combinable = useMemo(() => {
    const set = new Set<string>();
    for (const r of reactions) {
      if (picked.every((p) => r.elements.includes(p))) r.elements.forEach((e) => set.add(e));
    }
    return set;
  }, [picked]);

  const onTile = (el: ChemElement) => {
    if (!combineMode) {
      setSelected(el);
      return;
    }
    setPicked((prev) =>
      prev.includes(el.symbol)
        ? prev.filter((s) => s !== el.symbol)
        : prev.length >= MAX_PICK
          ? prev
          : [...prev, el.symbol],
    );
  };

  const startCombineWith = (el: ChemElement) => {
    setSelected(null);
    setCombineMode(true);
    setPicked([el.symbol]);
  };

  const halfLife = (iso: Isotope): string => {
    if (!iso.halfLife) return t("iso.stable");
    const { value, unit } = iso.halfLife;
    if (unit in BIG_YEARS) return `${trimNumber(value)}×10${sup(BIG_YEARS[unit])} ${t("hl.y")}`;
    return `${trimNumber(value)} ${t(`hl.${unit as "s"}`)}`;
  };

  const kindLabel = (k: Reaction["kind"]) => t(`rxKind.${k}`);

  const categoryLabel = (c: ElementCategory): string => {
    switch (c) {
      case "alkali-metal":
        return t("cat.alkali-metal");
      case "alkaline-earth-metal":
        return t("cat.alkaline-earth-metal");
      case "transition-metal":
        return t("cat.transition-metal");
      case "post-transition-metal":
        return t("cat.post-transition-metal");
      case "metalloid":
        return t("cat.metalloid");
      case "nonmetal":
        return t("cat.nonmetal");
      case "halogen":
        return t("cat.halogen");
      case "noble-gas":
        return t("cat.noble-gas");
      case "lanthanide":
        return t("cat.lanthanide");
      case "actinide":
        return t("cat.actinide");
      default:
        return t("cat.unknown");
    }
  };

  const normalizedQuery = query.trim().toLowerCase();

  const matches = useMemo(() => {
    const set = new Set<number>();
    if (!normalizedQuery && !activeCategory) return null;
    for (const el of elements) {
      const matchesQuery =
        !normalizedQuery ||
        el.name.toLowerCase().includes(normalizedQuery) ||
        el.symbol.toLowerCase().includes(normalizedQuery) ||
        String(el.number) === normalizedQuery;
      const matchesCategory = !activeCategory || el.category === activeCategory;
      if (matchesQuery && matchesCategory) set.add(el.number);
    }
    return set;
  }, [normalizedQuery, activeCategory]);

  const isDimmed = (el: ChemElement) => {
    if (combineMode) return !picked.includes(el.symbol) && !combinable.has(el.symbol);
    return matches !== null && !matches.has(el.number);
  };

  const clearFilters = () => {
    setQuery("");
    setActiveCategory(null);
  };

  return (
    <ToolShell
      slug="periodic-table"
      title={tc("tools.periodic-table.name")}
      sub={tc("tools.periodic-table.description")}
      width="wide"
    >
      <div className="space-y-4">
          {/* Controls */}
          <SettingsCard>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <OptionRow
                className="sm:max-w-xs"
                label={t("searchPlaceholder")}
                htmlFor="periodic-search"
              >
                <div className="relative">
                  <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="periodic-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="ps-9"
                  />
                </div>
              </OptionRow>
              {(query || activeCategory) && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  <X className="h-4 w-4 me-2" />
                  {t("clear")}
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label={t("mode")}>
              <Button
                type="button"
                size="sm"
                variant={combineMode ? "outline" : "default"}
                aria-pressed={!combineMode}
                onClick={() => setCombineMode(false)}
              >
                <Atom className="h-4 w-4 me-2" />
                {t("modeExplore")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={combineMode ? "default" : "outline"}
                aria-pressed={combineMode}
                onClick={() => setCombineMode(true)}
                data-testid="combine-toggle"
              >
                <FlaskConical className="h-4 w-4 me-2" />
                {t("modeCombine")}
              </Button>
            </div>

            {/* Legend / category filter — swatch colours are genuine content
                (each swatch IS the element-category colour used in the grid
                below), not decorative UI chrome; kept bespoke per the F3
                ruling for PeriodicTable. */}
            <div className="flex flex-wrap gap-2">
              {categoryOrder.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() =>
                    setActiveCategory((prev) => (prev === c ? null : c))
                  }
                  aria-pressed={activeCategory === c}
                  className={`flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    activeCategory === c
                      ? "border-foreground bg-muted"
                      : "border-transparent hover:bg-muted/60"
                  }`}
                >
                  {/* content value: category swatch colour, see comment above */}
                  <span
                    className={`inline-block h-3 w-3 rounded-sm ${categorySwatch[c]}`}
                    aria-hidden="true"
                  />
                  {categoryLabel(c)}
                </button>
              ))}
            </div>
          </SettingsCard>

          {/* Periodic grid — kept LTR regardless of UI direction. Cell
              category colours (categoryStyles) are genuine content: the
              whole point of the tool is encoding each element's category by
              colour, so they're allowlisted rather than routed through
              --bt-* tokens. */}
          <div className="overflow-x-auto">
            <div
              dir="ltr"
              data-testid="periodic-grid"
              className="grid gap-1 min-w-[760px]"
              style={{
                gridTemplateColumns: "repeat(18, minmax(0, 1fr))",
                gridTemplateRows: "repeat(10, minmax(0, 1fr))",
              }}
            >
              {elements.map((el) => (
                <button
                  key={el.number}
                  type="button"
                  data-testid="element-tile"
                  data-symbol={el.symbol}
                  onClick={() => onTile(el)}
                  aria-pressed={combineMode ? picked.includes(el.symbol) : undefined}
                  title={el.name}
                  style={{ gridColumn: el.xpos, gridRow: el.ypos }}
                  className={`group aspect-square rounded-sm border p-1 text-start leading-none transition-[transform,box-shadow] duration-150 hover:scale-[1.08] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    categoryStyles[el.category]
                  } ${isDimmed(el) ? "opacity-20" : "opacity-100"} ${
                    combineMode && picked.includes(el.symbol) ? "ring-2 ring-foreground ring-offset-1 ring-offset-background" : ""
                  }`}
                >
                  <span className="block text-[0.5rem] sm:text-[0.6rem] tabular-nums">
                    {el.number}
                  </span>
                  <span className="block text-xs sm:text-sm font-semibold">
                    {el.symbol}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {combineMode ? (
            <SettingsCard title={t("combineTitle")}>
              <div className="space-y-4" data-testid="combine-panel">
                <p className="text-sm text-muted-foreground">{t("combineHint", { max: MAX_PICK })}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {picked.length === 0 && (
                    <span className="text-sm text-muted-foreground">{t("combineEmpty")}</span>
                  )}
                  {picked.map((sym) => {
                    const el = elements.find((e) => e.symbol === sym)!;
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setPicked((p) => p.filter((s) => s !== sym))}
                        className={`flex items-center gap-1 rounded-md border px-2 py-1 text-sm font-semibold ${categoryStyles[el.category]}`}
                        aria-label={t("combineRemove", { name: el.name })}
                      >
                        <span dir="ltr">{sym}</span>
                        <X className="h-3 w-3" />
                      </button>
                    );
                  })}
                  {picked.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setPicked([])}>
                      {t("clear")}
                    </Button>
                  )}
                </div>

                {picked.length > 0 && found.exact.length === 0 && found.more.length === 0 && (
                  <p className="text-sm" data-testid="combine-none">
                    {picked.some((s) => elements.find((e) => e.symbol === s)?.category === "noble-gas")
                      ? t("combineNoble")
                      : t("combineNone")}
                  </p>
                )}

                {[
                  { list: found.exact, heading: t("combineExact") },
                  { list: found.more, heading: t("combineMore") },
                ].map(
                  ({ list, heading }) =>
                    list.length > 0 && (
                      <div key={heading} className="space-y-2">
                        <h3 className="text-sm font-semibold">{heading}</h3>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {list.map((r) => (
                            <div key={r.id} className="rounded-lg border p-3 space-y-1" data-testid="reaction-card">
                              <div className="flex items-start justify-between gap-2">
                                <div className="font-medium">{t(`rx.${r.id as "water"}.name`)}</div>
                                <Badge variant="outline" className="shrink-0 text-xs">
                                  {kindLabel(r.kind)}
                                </Badge>
                              </div>
                              <div dir="ltr" className="font-mono text-sm text-start">
                                {r.equation}
                              </div>
                              <p className="text-xs text-muted-foreground">{t(`rx.${r.id as "water"}.note`)}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ),
                )}
                <p className="text-xs text-muted-foreground">{t("combineDisclaimer")}</p>
              </div>
            </SettingsCard>
          ) : (
            <p className="text-xs text-muted-foreground">{t("hint")}</p>
          )}
      </div>

      {/* Detail dialog */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-md">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <span
                    dir="ltr"
                    className={`flex h-14 w-14 flex-col items-center justify-center rounded-md ${categoryStyles[selected.category]}`}
                  >
                    <span className="text-[0.6rem] tabular-nums">
                      {selected.number}
                    </span>
                    <span className="text-xl font-bold">{selected.symbol}</span>
                  </span>
                  <span>{selected.name}</span>
                </DialogTitle>
              </DialogHeader>
              <Tabs defaultValue="props">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="props">{t("tabProperties")}</TabsTrigger>
                  <TabsTrigger value="isotopes" data-testid="isotopes-tab">
                    {t("tabIsotopes")}
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="props">
                <StatStrip
                  items={[
                    { label: t("detail.number"), value: <span dir="ltr">{selected.number}</span> },
                    { label: t("detail.symbol"), value: <span dir="ltr">{selected.symbol}</span> },
                    { label: t("detail.mass"), value: <span dir="ltr">{selected.mass}</span> },
                    { label: t("detail.category"), value: categoryLabel(selected.category) },
                    { label: t("detail.group"), value: <span dir="ltr">{selected.group}</span> },
                    { label: t("detail.period"), value: <span dir="ltr">{selected.period}</span> },
                    { label: t("detail.block"), value: <span dir="ltr">{`${selected.block}-block`}</span> },
                  ]}
                />
                <dl className="mt-3 text-sm">
                  <dt className="text-muted-foreground">{t("detail.config")}</dt>
                  <dd dir="ltr" className="font-mono text-start">{selected.config}</dd>
                </dl>
                </TabsContent>
                <TabsContent value="isotopes">
                  <div className="max-h-72 overflow-y-auto rounded-md border" data-testid="isotopes-table">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-muted">
                        <tr>
                          <th className="px-3 py-2 text-start font-medium text-muted-foreground">{t("iso.isotope")}</th>
                          <th className="px-3 py-2 text-start font-medium text-muted-foreground">{t("iso.abundance")}</th>
                          <th className="px-3 py-2 text-start font-medium text-muted-foreground">{t("iso.halfLife")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {isotopesOf(selected.number).map((iso) => (
                          <tr key={iso.massNumber}>
                            <td className="px-3 py-1.5 font-medium" dir="ltr">
                              {sup(iso.massNumber)}
                              {selected.symbol}
                            </td>
                            <td className="px-3 py-1.5" dir="ltr">
                              {iso.abundance !== null ? `${iso.abundance}%` : "—"}
                            </td>
                            <td className="px-3 py-1.5">
                              {halfLife(iso)}
                              {iso.decay && (
                                <span className="ms-1 text-muted-foreground" dir="ltr">
                                  ({iso.decay})
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{t("iso.note")}</p>
                </TabsContent>
              </Tabs>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => startCombineWith(selected)}>
                <FlaskConical className="h-4 w-4 me-2" />
                {t("combineWith", { symbol: selected.symbol })}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </ToolShell>
  );
}
