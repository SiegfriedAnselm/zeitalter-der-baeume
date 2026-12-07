import { D, Decimal } from './num';
import type { Balance, CostDef, Effect, Id, NodeDef, Scaling, Wear, WearOption } from './types';

/**
 * Multiplikator für Level L nach der Level-Tabelle (×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6).
 * Über die Tabelle hinaus wächst er mit dem letzten Schritt weiter.
 */
export function levelMult(level: number, b: Balance): number {
  const t = b.levelMults;
  if (level <= 0) return 0;
  if (level <= t.length) return t[level - 1];
  const last = t[t.length - 1];
  const stepUp = t.length > 1 ? last / t[t.length - 2] : 1;
  return last * Math.pow(stepUp, level - t.length);
}

/** Faktor je Stufe bei multiplikativen Effekten: Stufe T+1 Level 1 = ×tierStep auf Stufe T Level 5. */
export function tierMult(b: Balance): number {
  return b.levelMults[b.levelMults.length - 1] * b.tierStep;
}

/**
 * Skalierung eines Effekts.
 * - Standard (multiplikativ): Basis × Level-Tabelle[L] × (Tabelle[5] × tierStep)^(T − 1)
 * - Mit `growth` (linear, z. B. „+5 % je Level“): Basis × (1 + growth × (L − 1)) × tierFactor^(T − 1)
 * Level 0 (nicht eingestellt) ergibt 0.
 */
export function scale(base: number, s: Scaling, tier: number, level: number, b: Balance): Decimal {
  if (level <= 0) return D(0);
  if (s.perTotalLevel) {
    const v = base * totalLevelsOf(tier, level, b.maxLevel);
    return D(s.cap !== undefined ? Math.sign(v) * Math.min(Math.abs(v), s.cap) : v);
  }
  if (s.cap !== undefined) {
    const v = scale(base, { ...s, cap: undefined }, tier, level, b).toNumber();
    return D(Math.sign(v) * Math.min(Math.abs(v), s.cap));
  }
  if (s.stepGrowth !== undefined) return D(base * level + (s.stepGrowth * level * (level - 1)) / 2);
  if (s.growth === undefined) {
    const tf = s.tierFactor ?? tierMult(b);
    return D(base).mul(levelMult(level, b)).mul(D(tf).pow(tier - 1));
  }
  const tf = s.tierFactor ?? b.linearTierFactor;
  return D(base)
    .mul(1 + s.growth * (level - 1))
    .mul(D(tf).pow(tier - 1));
}

export function effectBase(e: Effect): number {
  switch (e.type) {
    case 'produce':
    case 'convert':
      return e.perMin;
    case 'storage':
    case 'stat':
      return e.amount;
    case 'intel':
      return 0;
  }
}

export function effectValue(e: Effect, tier: number, level: number, b: Balance): Decimal {
  if (e.type === 'intel') return D(intelActive(e, tier, level) ? 1 : 0);
  if (e.type === 'storage') {
    // Lager wachsen je Level so stark wie die Levelkosten (geometrisch), sonst passen hohe Level nicht hinein.
    if (level <= 0) return D(0);
    const v = D(e.amount)
      .mul(D(b.storageLevelMult).pow(level - 1))
      .mul(D(e.tierFactor ?? b.storageTierFactor).pow(tier - 1));
    // Runde 3, Phase 2.5: Ein Stufenaufstieg darf das Lager nie verkleinern (Stufe II L1 ≥ Stufe I L5) –
    // sonst stand der Bestand danach über der Grenze (Spieltest 0.8.0, Bild 1).
    return tier > 1 ? Decimal.max(v, effectValue(e, tier - 1, b.maxLevel, b)) : v;
  }
  const v = scale(effectBase(e), e, tier, level, b);
  // Runde 3, Phase 2.8: Der Nachfolger (eigener Stufen-Knoten) löst den Vorgänger ab und ist nie schwächer als dessen
  // letztes Level – sonst würde ein Kauf etwas verschlechtern (lineare Effekte mit kleinem Stufenfaktor)
  if (tier > 1 && level > 0) {
    const prev = effectValue(e, tier - 1, b.maxLevel, b);
    if (prev.abs().gt(v.abs())) return prev;
  }
  return v;
}

/** Grundkosten-Satz für eine Stufe. */
export function tierCostBase(cost: CostDef, tier: number): Record<string, number> {
  const t = cost.tiers;
  return t[Math.min(tier, t.length) - 1] ?? {};
}

/**
 * Grundkosten für Stufe/Level (Mengen auf Grundkosten-Niveau, noch ohne Level- und Stufenfaktor).
 * Mit `levels` (Level n = n Ressourcen, Runde 3): die ersten `level` Güter der Stufe, ab Stufe II je Stufe
 * `stageExtra` mehr (Runde 3, Phase 2.9). Sonst (Test-Inhalte):
 * Grundkosten der Stufe plus eigene Zusätze (`extras`, kumulativ).
 */
export function baseCostFor(cost: CostDef, tier: number, level: number, stageExtra = 0): Record<string, number> {
  if (cost.levels?.length) {
    const list = cost.levels[Math.min(tier, cost.levels.length) - 1] ?? [];
    const out: Record<string, number> = {};
    // Runde 3, Phase 2.9: Stufe T beginnt mit (T − 1) × stageExtra Gütern mehr (Stufe II Level 1 = zwei Güter)
    for (const [r, v] of list.slice(0, Math.max(1, level + (tier - 1) * stageExtra))) out[r] = (out[r] ?? 0) + v;
    return out;
  }
  const out: Record<string, number> = { ...tierCostBase(cost, tier) };
  if (cost.extras) for (const [r, v] of Object.entries(ownExtras(cost.extras, level))) out[r] = (out[r] ?? 0) + v;
  return out;
}

/** Eigene Kostenleiter: alle Zusätze bis einschließlich `level` (kumulativ; gleiche Rohstoffe addieren sich). */
function ownExtras(extras: Record<number, Record<string, number>>, level: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [l, add] of Object.entries(extras)) {
    if (Number(l) > level) continue;
    for (const [r, v] of Object.entries(add)) out[r] = (out[r] ?? 0) + v;
  }
  return out;
}

/**
 * Kettenschritte je Knoten (für die Kosten nach Position in der Kette). Nur Verarbeitungsglieder zählen:
 * Ein Glied mit Umwandlung ist 1 + der höchste Schritt der Glieder derselben Kategorie, deren Produkt es verbraucht.
 * Anfangsglieder zählen 0: reine Hersteller, Glieder, die einen Rohstoff aus einer Abbauzone liefern (`raw`, z. B. der
 * Holzfäller mit Stämmen), und Glieder, deren Eingänge nur aus anderen Kategorien kommen (z. B. Lagerfeuer).
 */
export function chainSteps(nodes: NodeDef[], isRaw: (res: string) => boolean): Map<string, number> {
  const out = new Map<string, number>();
  const byCat = new Map<string, NodeDef[]>();
  for (const n of nodes) byCat.set(n.category, [...(byCat.get(n.category) ?? []), n]);
  const visiting = new Set<string>();
  const step = (n: NodeDef): number => {
    const known = out.get(n.id);
    if (known !== undefined) return known;
    // Runde 3, Phase 2.9: fester Kettenschritt für Glieder, die in eine andere Kategorie umgezogen sind (Gießerei)
    if (n.chainStep !== undefined) {
      out.set(n.id, n.chainStep);
      return n.chainStep;
    }
    const conv = n.effects.find((e) => e.type === 'convert');
    if (!conv || conv.type !== 'convert' || Object.keys(conv.output).every(isRaw) || visiting.has(n.id)) {
      out.set(n.id, 0);
      return 0;
    }
    visiting.add(n.id);
    let best = -1;
    for (const res of Object.keys(allInputs(conv))) {
      for (const m of byCat.get(n.category) ?? []) {
        if (m === n) continue;
        const makes = m.effects.some(
          (e) => (e.type === 'produce' && e.res === res) || (e.type === 'convert' && res in e.output),
        );
        if (makes) best = Math.max(best, step(m));
      }
    }
    visiting.delete(n.id);
    const v = best + 1;
    out.set(n.id, v);
    return v;
  };
  for (const n of nodes) step(n);
  return out;
}

/**
 * Kosten, um Level `level` auf Stufe `tier` zu kaufen:
 * (Grundkosten [+ Zweit-Rohstoff ab Level 2] + Zusatz-Rohstoffe ab Level 4) × levelMult^(L − 1) × tierMult^(T − 1) × Kostenfaktor.
 * Der Kostenfaktor enthält auch den Faktor für die Position in der Kette (siehe `chainSteps`).
 * Verarbeiter (mit Umwandlung) haben einen steileren Level-Faktor. `ring` = Einführungs-Zeitalter des Knotens.
 */
export function levelCost(
  def: NodeDef,
  tier: number,
  level: number,
  b: Balance,
  costFactor = 1,
  ring = 1,
): Record<string, Decimal> {
  if (def.firstFree && tier === 1 && level === 1) return {};
  void ring;
  if (def.cost.table?.length) {
    // Runde 3, Phase 3: feste Tabelle (Wohnhaus), danach mit dem Level-Faktor weiter
    const t = def.cost.table;
    const row = t[Math.min(level, t.length) - 1];
    const k = Math.pow(def.cost.levelMult ?? b.costLevelMult, Math.max(0, level - t.length)) * costFactor;
    return Object.fromEntries(Object.entries(row).map(([r, v]) => [r, D(v).mul(k).ceil()]));
  }
  const base = baseCostFor(def.cost, tier, level, b.stageExtraGoods ?? 0);
  const processor = def.effects.some((e) => e.type === 'convert');
  const lm = def.cost.levelMult ?? (processor ? b.costLevelMultProcessor : b.costLevelMult);
  const tm = def.cost.tierMult ?? b.costTierMult;
  const out: Record<string, Decimal> = {};
  for (const [res, amount] of Object.entries(base)) {
    out[res] = D(amount)
      .mul(D(lm).pow(level - 1))
      .mul(D(tm).pow(tier - 1))
      .mul(costFactor)
      .ceil();
  }
  return out;
}

/**
 * Benötigtes Zeitalter für Stufe T eines Knotens, der in Zeitalter `ring` eingeführt wird:
 * Stufe I im Einführungs-Zeitalter, jede weitere Stufe ein Zeitalter später; ab der Obergrenze unbegrenzt.
 */
/** Runde 3, Phase 2.8: Kennung des Stufen-Knotens (Stufe I = Grundkennung). */
export const stageId = (id: string, stage: number): string => (stage <= 1 ? id : `${id}_t${stage}`);

export function tierAgeRequirement(tier: number, b: Balance, ring = 1): number {
  return Math.min(ring + tier - 1, b.tierAgeCap);
}

/** Anzahl Level, die ein Knoten insgesamt zählt (Stufen eingerechnet). */
export function totalLevelsOf(tier: number, level: number, maxLevel: number): number {
  return (tier - 1) * maxLevel + level;
}

/**
 * Verbraucht `to` ein Produkt von `from`? Nur dann zeigt die Kette einen Pfeil (mit Rate) zwischen den Gliedern;
 * unabhängige Quellen (z. B. Sammler, Jäger, Fischer, Feld) stehen ohne Pfeil untereinander.
 */
export function feedsInto(from: NodeDef, to: NodeDef): boolean {
  const ins = new Set<string>();
  for (const e of to.effects) if (e.type === 'convert') for (const r of Object.keys(allInputs(e))) ins.add(r);
  return from.effects.some(
    (e) => (e.type === 'produce' && ins.has(e.res)) || (e.type === 'convert' && Object.keys(e.output).some((r) => ins.has(r))),
  );
}

/** Ist ein Aufklärungs-Effekt auf Stufe/Level aktiv? (Ab Level `level` der Stufe I, auf höheren Stufen immer.) */
export function intelActive(e: { level?: number }, tier: number, level: number): boolean {
  if (level <= 0) return false;
  return tier > 1 || level >= (e.level ?? 1);
}

type ConvertEffect = Extract<Effect, { type: 'convert' }>;

/** Eingänge eines Verarbeiters auf Stufe `tier`: Grundrezept plus alle `tierInputs` bis zu dieser Stufe. */
export function convertInput(e: ConvertEffect, tier: number): Record<Id, number> {
  if (!e.tierInputs) return e.input;
  const out: Record<Id, number> = { ...e.input };
  for (const [t, extra] of Object.entries(e.tierInputs)) if (Number(t) <= tier) Object.assign(out, extra);
  return out;
}

/** Alle Eingänge, die ein Verarbeiter auf irgendeiner Stufe braucht (für Inhalts-Fragen wie „Wird gebraucht für“). */
export function allInputs(e: ConvertEffect): Record<Id, number> {
  return convertInput(e, Infinity);
}

/** Alle Rohstoffe, die in den Kosten eines Knotens vorkommen können (Level-Reihen, Stufen, Zweit-Rohstoff, eigene Zusätze). */
export function costResources(cost: CostDef): Set<Id> {
  const out = new Set<Id>();
  for (const l of cost.levels ?? []) for (const [r] of l) out.add(r);
  for (const row of cost.table ?? []) Object.keys(row).forEach((r) => out.add(r));
  for (const t of cost.tiers) Object.keys(t).forEach((r) => out.add(r));
  if (cost.second) Object.keys(cost.second).forEach((r) => out.add(r));
  if (cost.extras) for (const x of Object.values(cost.extras)) Object.keys(x).forEach((r) => out.add(r));
  return out;
}

/** Hauptertrag eines Glieds (für Verschleiß „1 je n Stück“): produce-Rohstoff bzw. erster Ausgang der Umwandlung. */
export function mainOutput(e: Effect): { res: Id; amount: number } | null {
  if (e.type === 'produce') return { res: e.res, amount: 1 };
  if (e.type === 'convert') {
    const [res, amount] = Object.entries(e.output)[0] ?? [];
    return res ? { res, amount } : null;
  }
  return null;
}

/** Ist der Verschleiß eines Effekts auf dieser Stufe (und diesem Level) aktiv? */
export function wearActive(e: Effect, tier: number, level = Infinity): boolean {
  if ((e.type !== 'produce' && e.type !== 'convert') || !e.wear) return false;
  const from = e.wear.fromTier ?? 2;
  return tier > from || (tier === from && level >= (e.wear.fromLevel ?? 1));
}

/** Alle Werkzeuge, die ein Verschleiß annimmt: zuerst das Grundwerkzeug, dann die besseren. */
export function wearOptions(w: Wear): WearOption[] {
  return [{ res: w.res, per: w.per }, ...(w.alts ?? [])];
}
