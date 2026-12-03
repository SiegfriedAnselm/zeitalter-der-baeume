import { D, Decimal } from './num';
import type { Balance, CostDef, Effect, NodeDef, Scaling } from './types';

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
  }
}

export function effectValue(e: Effect, tier: number, level: number, b: Balance): Decimal {
  if (e.type === 'storage') {
    // Lager wachsen je Level so stark wie die Levelkosten (geometrisch), sonst passen hohe Level nicht hinein.
    if (level <= 0) return D(0);
    return D(e.amount)
      .mul(D(b.storageLevelMult).pow(level - 1))
      .mul(D(e.tierFactor ?? b.storageTierFactor).pow(tier - 1));
  }
  return scale(effectBase(e), e, tier, level, b);
}

/** Grundkosten-Satz für eine Stufe. */
export function tierCostBase(cost: CostDef, tier: number): Record<string, number> {
  const t = cost.tiers;
  return t[Math.min(tier, t.length) - 1] ?? {};
}

/**
 * Zusatz-Rohstoffe der hohen Level: Ab Level `levelExtras.fromLevel` kommt je Level ein weiterer Rohstoff
 * des Zeitalters dazu, in dem die Stufe frei wird (Level 4: einer, Level 5: zwei …). Rohstoffe, die schon in
 * den Grundkosten stehen, werden übersprungen. Menge je Zusatz-Rohstoff: `share` × Durchschnitt der Grundkosten.
 * Knoten können eigene Zusätze angeben (`CostDef.extras`) oder sie abschalten (`extras: false`).
 */
export function levelExtras(def: NodeDef, tier: number, level: number, b: Balance, ring = 1): Record<string, number> {
  const x = b.levelExtras;
  const extras = def.cost.extras;
  if (extras === false || level < x.fromLevel) return {};
  const base = tierCostBase(def.cost, tier);
  if (b.prestige.resource in base) return {};
  if (extras) {
    const out: Record<string, number> = {};
    for (let l = x.fromLevel; l <= level; l++) Object.assign(out, extras[l] ?? {});
    return out;
  }
  const age = Math.min(tierAgeRequirement(tier, b, ring), b.tierAgeCap);
  const pool = (x.perAge[age] ?? []).filter((r) => !(r in base));
  const count = Math.min(level - x.fromLevel + 1, pool.length);
  const vals = Object.values(base);
  const avg = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : 0;
  const amount = Math.max(1, Math.round(avg * x.share));
  const out: Record<string, number> = {};
  for (const r of pool.slice(0, count)) out[r] = amount;
  return out;
}

/**
 * Kosten, um Level `level` auf Stufe `tier` zu kaufen:
 * (Grundkosten + Zusatz-Rohstoffe ab Level 4) × levelMult^(L − 1) × tierMult^(T − 1) × Kostenfaktor.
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
  const base = { ...tierCostBase(def.cost, tier), ...levelExtras(def, tier, level, b, ring) };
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
export function tierAgeRequirement(tier: number, b: Balance, ring = 1): number {
  return Math.min(ring + tier - 1, b.tierAgeCap);
}

/** Anzahl Level, die ein Knoten insgesamt zählt (Stufen eingerechnet). */
export function totalLevelsOf(tier: number, level: number, maxLevel: number): number {
  return (tier - 1) * maxLevel + level;
}
