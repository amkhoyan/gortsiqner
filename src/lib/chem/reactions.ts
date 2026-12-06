/**
 * A short, hand-picked list of well-known reactions for the Periodic Table's
 * "Combine elements" panel. It is not a reaction predictor: picking elements
 * shows the reactions in this list that use them. Names and notes live in
 * messages under Tools.PeriodicTable.rx.<id>.
 */

export type ReactionKind = "synthesis" | "combustion" | "displacement" | "acidBase" | "decomposition";

export interface Reaction {
  id: string;
  /** Every element that takes part, by symbol. */
  elements: string[];
  equation: string;
  /** The product the reaction is known for. */
  product: string;
  kind: ReactionKind;
}

export const reactions: Reaction[] = [
  { id: "water", elements: ["H", "O"], equation: "2H₂ + O₂ → 2H₂O", product: "H₂O", kind: "combustion" },
  { id: "peroxide", elements: ["H", "O"], equation: "2H₂O₂ → 2H₂O + O₂", product: "O₂", kind: "decomposition" },
  { id: "ozone", elements: ["O"], equation: "3O₂ → 2O₃", product: "O₃", kind: "synthesis" },
  { id: "hcl", elements: ["H", "Cl"], equation: "H₂ + Cl₂ → 2HCl", product: "HCl", kind: "synthesis" },
  { id: "hf", elements: ["H", "F"], equation: "H₂ + F₂ → 2HF", product: "HF", kind: "synthesis" },
  { id: "h2s", elements: ["H", "S"], equation: "H₂ + S → H₂S", product: "H₂S", kind: "synthesis" },
  { id: "ammonia", elements: ["N", "H"], equation: "N₂ + 3H₂ ⇌ 2NH₃", product: "NH₃", kind: "synthesis" },
  { id: "methane", elements: ["C", "H"], equation: "C + 2H₂ → CH₄", product: "CH₄", kind: "synthesis" },
  { id: "co2", elements: ["C", "O"], equation: "C + O₂ → CO₂", product: "CO₂", kind: "combustion" },
  { id: "co", elements: ["C", "O"], equation: "2C + O₂ → 2CO", product: "CO", kind: "combustion" },
  { id: "methaneBurn", elements: ["C", "H", "O"], equation: "CH₄ + 2O₂ → CO₂ + 2H₂O", product: "CO₂ + H₂O", kind: "combustion" },
  { id: "photosynthesis", elements: ["C", "H", "O"], equation: "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", product: "C₆H₁₂O₆", kind: "synthesis" },
  { id: "nacl", elements: ["Na", "Cl"], equation: "2Na + Cl₂ → 2NaCl", product: "NaCl", kind: "synthesis" },
  { id: "kcl", elements: ["K", "Cl"], equation: "2K + Cl₂ → 2KCl", product: "KCl", kind: "synthesis" },
  { id: "naWater", elements: ["Na", "H", "O"], equation: "2Na + 2H₂O → 2NaOH + H₂", product: "NaOH", kind: "displacement" },
  { id: "kWater", elements: ["K", "H", "O"], equation: "2K + 2H₂O → 2KOH + H₂", product: "KOH", kind: "displacement" },
  { id: "liWater", elements: ["Li", "H", "O"], equation: "2Li + 2H₂O → 2LiOH + H₂", product: "LiOH", kind: "displacement" },
  { id: "caWater", elements: ["Ca", "H", "O"], equation: "Ca + 2H₂O → Ca(OH)₂ + H₂", product: "Ca(OH)₂", kind: "displacement" },
  { id: "slakedLime", elements: ["Ca", "O", "H"], equation: "CaO + H₂O → Ca(OH)₂", product: "Ca(OH)₂", kind: "synthesis" },
  { id: "mgo", elements: ["Mg", "O"], equation: "2Mg + O₂ → 2MgO", product: "MgO", kind: "combustion" },
  { id: "cao", elements: ["Ca", "O"], equation: "2Ca + O₂ → 2CaO", product: "CaO", kind: "synthesis" },
  { id: "caco3", elements: ["Ca", "C", "O"], equation: "CaO + CO₂ → CaCO₃", product: "CaCO₃", kind: "synthesis" },
  { id: "caf2", elements: ["Ca", "F"], equation: "Ca + F₂ → CaF₂", product: "CaF₂", kind: "synthesis" },
  { id: "rust", elements: ["Fe", "O"], equation: "4Fe + 3O₂ → 2Fe₂O₃", product: "Fe₂O₃", kind: "synthesis" },
  { id: "fes", elements: ["Fe", "S"], equation: "Fe + S → FeS", product: "FeS", kind: "synthesis" },
  { id: "al2o3", elements: ["Al", "O"], equation: "4Al + 3O₂ → 2Al₂O₃", product: "Al₂O₃", kind: "synthesis" },
  { id: "thermite", elements: ["Fe", "Al", "O"], equation: "Fe₂O₃ + 2Al → Al₂O₃ + 2Fe", product: "Fe", kind: "displacement" },
  { id: "cuo", elements: ["Cu", "O"], equation: "2Cu + O₂ → 2CuO", product: "CuO", kind: "synthesis" },
  { id: "zno", elements: ["Zn", "O"], equation: "2Zn + O₂ → 2ZnO", product: "ZnO", kind: "synthesis" },
  { id: "znAcid", elements: ["Zn", "H", "Cl"], equation: "Zn + 2HCl → ZnCl₂ + H₂", product: "H₂", kind: "displacement" },
  { id: "tarnish", elements: ["Ag", "H", "S", "O"], equation: "4Ag + 2H₂S + O₂ → 2Ag₂S + 2H₂O", product: "Ag₂S", kind: "synthesis" },
  { id: "so2", elements: ["S", "O"], equation: "S + O₂ → SO₂", product: "SO₂", kind: "combustion" },
  { id: "h2so4", elements: ["H", "S", "O"], equation: "SO₃ + H₂O → H₂SO₄", product: "H₂SO₄", kind: "synthesis" },
  { id: "no2", elements: ["N", "O"], equation: "2NO + O₂ → 2NO₂", product: "NO₂", kind: "synthesis" },
  { id: "nh4cl", elements: ["N", "H", "Cl"], equation: "NH₃ + HCl → NH₄Cl", product: "NH₄Cl", kind: "acidBase" },
  { id: "sio2", elements: ["Si", "O"], equation: "Si + O₂ → SiO₂", product: "SiO₂", kind: "synthesis" },
  { id: "p4o10", elements: ["P", "O"], equation: "P₄ + 5O₂ → P₄O₁₀", product: "P₄O₁₀", kind: "combustion" },
  { id: "sodaVinegar", elements: ["Na", "H", "C", "O"], equation: "NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂", product: "CO₂", kind: "acidBase" },
];

/**
 * Reactions that use every picked element: exact matches (no other elements
 * involved) first, then the ones that also need something else.
 */
export function findReactions(picked: string[]): { exact: Reaction[]; more: Reaction[] } {
  if (picked.length === 0) return { exact: [], more: [] };
  const want = new Set(picked);
  const exact: Reaction[] = [];
  const more: Reaction[] = [];
  for (const r of reactions) {
    const has = new Set(r.elements);
    if (![...want].every((s) => has.has(s))) continue;
    if (has.size === want.size) exact.push(r);
    else more.push(r);
  }
  return { exact, more };
}

/** Symbols that appear in at least one reaction, to hint which tiles do something. */
export const reactiveSymbols = new Set(reactions.flatMap((r) => r.elements));
