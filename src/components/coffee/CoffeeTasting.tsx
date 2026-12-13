"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Download, Pencil, Plus, Save, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { SliderRow } from "@/components/shared/SliderRow";
import { downloadText } from "@/lib/download";
import {
  FLAVOR_WHEEL,
  PROCESSES,
  ROASTS,
  SCORE_KEYS,
  STORAGE_KEY,
  TASTE_METHODS,
  blankNote,
  mergeNotes,
  overall,
  parseData,
  todayStr,
  type TastingData,
  type TastingNote,
} from "@/lib/coffee/tasting";

const SLUG = "coffee-tasting-notes";
const FAMILY_COLOR = Object.fromEntries(FLAVOR_WHEEL.map((f) => [f.family, f.color]));

function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r0, a0)} L${p(r1, a0)} A${r1},${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

/** Radial label: rotated along the middle angle, flipped on the left half so it reads left-to-right. */
function RadialText({ cx, cy, r, a, children, size, color }: { cx: number; cy: number; r: number; a: number; children: string; size: number; color: string }) {
  const deg = (a * 180) / Math.PI;
  const flip = deg > 90 && deg < 270;
  const x = cx + r * Math.cos(a);
  const y = cy + r * Math.sin(a);
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor="middle"
      dominantBaseline="central"
      transform={`rotate(${flip ? deg + 180 : deg} ${x} ${y})`}
      style={{ pointerEvents: "none", userSelect: "none" }}
    >
      {children}
    </text>
  );
}

function FlavorWheel({
  selected,
  onToggle,
  label,
  t: tk,
}: {
  selected: string[];
  onToggle: (id: string) => void;
  label: string;
  t: (k: string) => string;
}) {
  const S = 420;
  const c = S / 2;
  const total = FLAVOR_WHEEL.reduce((a, f) => a + f.notes.length, 0);
  const per = (Math.PI * 2) / total;
  let a = -Math.PI / 2;
  const sel = new Set(selected);
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="w-full max-w-[460px] mx-auto h-auto" role="group" aria-label={label} data-testid="flavor-wheel">
      {FLAVOR_WHEEL.map((f) => {
        const a0 = a;
        const a1 = a + per * f.notes.length;
        a = a1;
        const famSel = f.notes.some((n) => sel.has(`${f.family}.${n}`));
        return (
          <g key={f.family}>
            <path d={arc(c, c, 38, 112, a0, a1)} fill={f.color} opacity={famSel ? 1 : 0.8} stroke="var(--bt-surface, #fff)" strokeWidth={2} />
            <RadialText cx={c} cy={c} r={76} a={(a0 + a1) / 2} size={10.5} color="#fff">
              {tk(`families.${f.family}`)}
            </RadialText>
            {f.notes.map((n, i) => {
              const id = `${f.family}.${n}`;
              const on = sel.has(id);
              const b0 = a0 + per * i;
              const b1 = b0 + per;
              return (
                <g
                  key={id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={tk(`notes.${n}`)}
                  onClick={() => onToggle(id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onToggle(id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none [&:focus-visible>path]:stroke-[var(--bt-ink)]"
                >
                  <path
                    d={arc(c, c, 114, on ? 208 : 200, b0, b1)}
                    fill={f.color}
                    opacity={on ? 1 : 0.28}
                    stroke="var(--bt-surface, #fff)"
                    strokeWidth={1.5}
                  />
                  <RadialText cx={c} cy={c} r={158} a={(b0 + b1) / 2} size={9} color={on ? "#fff" : "var(--bt-ink, #222)"}>
                    {tk(`notes.${n}`)}
                  </RadialText>
                </g>
              );
            })}
          </g>
        );
      })}
      <circle cx={c} cy={c} r={36} fill="var(--bt-surface, #fff)" />
      <text x={c} y={c} textAnchor="middle" dominantBaseline="central" fontSize={22}>
        ☕
      </text>
    </svg>
  );
}

function Radar({ note, labels, size = 180 }: { note: TastingNote; labels: string[]; size?: number }) {
  const c = size / 2;
  const R = size / 2 - 26;
  const n = SCORE_KEYS.length;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
    return [c + Math.cos(a) * R * (v / 10), c + Math.sin(a) * R * (v / 10)];
  };
  const poly = SCORE_KEYS.map((k, i) => pt(i, note.scores[k]).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden className="shrink-0">
      {[2.5, 5, 7.5, 10].map((v) => (
        <polygon key={v} points={SCORE_KEYS.map((_, i) => pt(i, v).join(",")).join(" ")} fill="none" stroke="var(--bt-line)" />
      ))}
      <polygon points={poly} fill="var(--bt-cat-coffee-fg)" fillOpacity={0.25} stroke="var(--bt-cat-coffee-fg)" strokeWidth={2} />
      {labels.map((l, i) => {
        const [x, y] = pt(i, 12.3);
        return (
          <text key={i} x={x} y={y} fontSize={9} textAnchor="middle" dominantBaseline="central" fill="var(--bt-ink-2, #555)">
            {l}
          </text>
        );
      })}
    </svg>
  );
}

export default function CoffeeTasting() {
  const t = useTranslations("Tools.CoffeeTasting");
  const tk = t as unknown as (key: string, values?: Record<string, string | number>) => string;
  const tc = useTranslations("ToolsConfig");
  const [data, setData] = useState<TastingData>({ v: 1, notes: [] });
  const [draft, setDraft] = useState<TastingNote | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"date" | "score">("date");
  const loaded = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setData(parseData(localStorage.getItem(STORAGE_KEY)));
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      toast.error(t("storageFull"));
    }
  }, [data, t]);

  const scoreLabels = SCORE_KEYS.map((k) => tk(`scores.${k}`));
  const flavorName = (id: string) => tk(`notes.${id.split(".")[1]}`);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = data.notes.filter(
      (n) =>
        !q ||
        [n.name, n.roaster, n.origin, n.notes, ...n.flavors.map(flavorName)].some((s) => s.toLowerCase().includes(q)),
    );
    return filtered.sort((a, b) => (sort === "score" ? overall(b) - overall(a) : a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  }, [data.notes, query, sort]);

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) {
      toast.error(t("nameRequired"));
      return;
    }
    const clean = { ...draft, name: draft.name.trim() };
    setData((d) => {
      const exists = d.notes.some((n) => n.id === clean.id);
      return { v: 1, notes: exists ? d.notes.map((n) => (n.id === clean.id ? clean : n)) : [clean, ...d.notes] };
    });
    setDraft(null);
    toast.success(t("saved"));
  };
  const remove = (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    setData((d) => ({ v: 1, notes: d.notes.filter((n) => n.id !== id) }));
  };
  const toggleFlavor = (id: string) =>
    setDraft((d) => (d ? { ...d, flavors: d.flavors.includes(id) ? d.flavors.filter((f) => f !== id) : [...d.flavors, id] } : d));
  const exportJson = () => downloadText(JSON.stringify(data, null, 2), `coffee-tasting-${todayStr()}.json`, "application/json");
  const importJson = async (file: File) => {
    const incoming = parseData(await file.text());
    if (!incoming.notes.length) {
      toast.error(t("importFailed"));
      return;
    }
    const [merged, added] = mergeNotes(data, incoming);
    setData(merged);
    toast.success(t("imported", { count: added }));
  };

  const field = <K extends keyof TastingNote>(k: K, v: TastingNote[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-4xl mx-auto space-y-6">
        {!draft && (
          <div className="flex flex-wrap gap-2 items-center">
            <Button onClick={() => setDraft(blankNote())} data-testid="tasting-new">
              <Plus className="h-4 w-4 me-1" /> {t("newTasting")}
            </Button>
            <div className="flex-1" />
            <Button variant="outline" size="sm" onClick={exportJson} disabled={!data.notes.length}>
              <Download className="h-4 w-4 me-1" /> {t("export")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4 me-1" /> {t("import")}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = "";
              }}
            />
          </div>
        )}

        {draft && (
          <div className="space-y-6" data-testid="tasting-editor">
            <SettingsCard title={t("theCoffee")}>
              <div className="grid gap-4 sm:grid-cols-2">
                <OptionRow label={t("name")} htmlFor="ct-name">
                  <Input id="ct-name" value={draft.name} placeholder={t("namePlaceholder")} onChange={(e) => field("name", e.target.value)} data-testid="tasting-name" />
                </OptionRow>
                <OptionRow label={t("roaster")} htmlFor="ct-roaster">
                  <Input id="ct-roaster" value={draft.roaster} onChange={(e) => field("roaster", e.target.value)} />
                </OptionRow>
                <OptionRow label={t("origin")} htmlFor="ct-origin">
                  <Input id="ct-origin" value={draft.origin} placeholder={t("originPlaceholder")} onChange={(e) => field("origin", e.target.value)} />
                </OptionRow>
                <OptionRow label={t("date")} htmlFor="ct-date">
                  <Input id="ct-date" type="date" dir="ltr" value={draft.date} onChange={(e) => field("date", e.target.value || todayStr())} />
                </OptionRow>
                <OptionRow label={t("process")} htmlFor="ct-process">
                  <Select value={draft.process} onValueChange={(v) => field("process", v as TastingNote["process"])}>
                    <SelectTrigger id="ct-process"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PROCESSES.map((p) => <SelectItem key={p} value={p}>{tk(`processes.${p}`)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </OptionRow>
                <OptionRow label={t("roast")} htmlFor="ct-roast">
                  <Select value={draft.roast} onValueChange={(v) => field("roast", v as TastingNote["roast"])}>
                    <SelectTrigger id="ct-roast"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ROASTS.map((p) => <SelectItem key={p} value={p}>{tk(`roasts.${p}`)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </OptionRow>
                <OptionRow label={t("method")} htmlFor="ct-method">
                  <Select value={draft.method} onValueChange={(v) => field("method", v as TastingNote["method"])}>
                    <SelectTrigger id="ct-method"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TASTE_METHODS.map((p) => <SelectItem key={p} value={p}>{tk(`methods.${p}`)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </OptionRow>
              </div>
            </SettingsCard>

            <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
              <SettingsCard title={t("scoresTitle")} description={t("scoresHint")}>
                {SCORE_KEYS.map((k) => (
                  <SliderRow
                    key={k}
                    label={tk(`scores.${k}`)}
                    value={draft.scores[k]}
                    min={0}
                    max={10}
                    step={0.5}
                    onChange={(v) => field("scores", { ...draft.scores, [k]: v })}
                  />
                ))}
              </SettingsCard>
              <SettingsCard title={t("overall")}>
                <div className="flex flex-col items-center gap-2">
                  <div className="text-4xl font-semibold tabular-nums" data-testid="tasting-overall">{overall(draft).toFixed(1)}</div>
                  <Radar note={draft} labels={scoreLabels} size={220} />
                </div>
              </SettingsCard>
            </div>

            <SettingsCard title={t("flavorsTitle")} description={t("flavorsHint")}>
              <FlavorWheel selected={draft.flavors} onToggle={toggleFlavor} label={t("flavorsTitle")} t={tk} />
              <div className="flex flex-wrap gap-2 min-h-[2rem]">
                {draft.flavors.length === 0 ? (
                  <span className="text-sm text-muted-foreground">{t("noFlavors")}</span>
                ) : (
                  draft.flavors.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleFlavor(id)}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm text-white"
                      style={{ background: FAMILY_COLOR[id.split(".")[0]] }}
                      aria-label={t("removeFlavor", { flavor: flavorName(id) })}
                    >
                      {flavorName(id)} <X className="h-3 w-3" />
                    </button>
                  ))
                )}
              </div>
            </SettingsCard>

            <SettingsCard title={t("notesTitle")}>
              <Textarea rows={4} value={draft.notes} placeholder={t("notesPlaceholder")} onChange={(e) => field("notes", e.target.value)} />
            </SettingsCard>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDraft(null)}>
                {t("cancel")}
              </Button>
              <Button onClick={save} data-testid="tasting-save">
                <Save className="h-4 w-4 me-1" /> {t("save")}
              </Button>
            </div>
          </div>
        )}

        {!draft && (
          <SettingsCard
            title={t("journal", { count: data.notes.length })}
            action={
              data.notes.length > 1 ? (
                <Select value={sort} onValueChange={(v) => setSort(v as "date" | "score")}>
                  <SelectTrigger className="h-8 w-40" aria-label={t("sortBy")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">{t("sortDate")}</SelectItem>
                    <SelectItem value="score">{t("sortScore")}</SelectItem>
                  </SelectContent>
                </Select>
              ) : undefined
            }
          >
            {data.notes.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("empty")}</p>
            ) : (
              <>
                {data.notes.length > 3 && (
                  <div className="relative">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="ps-9" value={query} placeholder={t("search")} onChange={(e) => setQuery(e.target.value)} />
                  </div>
                )}
                <ul className="space-y-3" data-testid="tasting-list">
                  {list.map((n) => (
                    <li key={n.id} className="flex flex-col sm:flex-row gap-3 rounded-xl border border-[var(--bt-line)] p-3">
                      <Radar note={n} labels={scoreLabels} size={150} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold truncate">{n.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {[n.roaster, n.origin, tk(`processes.${n.process}`), tk(`roasts.${n.roast}`), tk(`methods.${n.method}`)].filter(Boolean).join(" · ")}
                            </div>
                            <div className="text-xs text-muted-foreground" dir="ltr">{n.date}</div>
                          </div>
                          <div className="text-2xl font-semibold tabular-nums">{overall(n).toFixed(1)}</div>
                        </div>
                        {n.flavors.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {n.flavors.map((id) => (
                              <span key={id} className="rounded-full px-2 py-0.5 text-xs text-white" style={{ background: FAMILY_COLOR[id.split(".")[0]] }}>
                                {flavorName(id)}
                              </span>
                            ))}
                          </div>
                        )}
                        {n.notes && <p className="text-sm whitespace-pre-wrap">{n.notes}</p>}
                        <div className="flex gap-1 pt-1">
                          <Button variant="ghost" size="sm" onClick={() => setDraft({ ...n })}>
                            <Pencil className="h-4 w-4 me-1" /> {t("edit")}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => remove(n.id)}>
                            <Trash2 className="h-4 w-4 me-1" /> {t("delete")}
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="text-xs text-muted-foreground">{t("storageNote")}</p>
          </SettingsCard>
        )}
      </div>
    </ToolShell>
  );
}
