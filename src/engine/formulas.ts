import { D, Decimal } from './num';
import type { Balance, CostDef, Effect, NodeDef, Scaling } from './types';

/**
 * Skalierung eines Effekts:
 * Basis × (1 + growth × (L − 1)) × tierFactor^(T − 1)
 * Level 0 (nicht eingestellt) ergibt 0.
 */
export function scale(base: number, s: Scaling, tier: number, level: number, b: Balance): Decimal {
  if (level <= 0) return D(0);
  const growth = s.growth ?? b.levelGrowth;
  const tf = s.tierFactor ?? b.tierFactor;
  return D(base)
    .mul(1 + growth * (level - 1))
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
  if (e.type === 'storage' && e.tierFactor === undefined) return scale(effectBase(e), { ...e, tierFactor: b.storageTierFactor }, tier, level, b);
  return scale(effectBase(e), e, tier, level, b);
}

/** Grundkosten-Satz für eine Stufe. */
export function tierCostBase(cost: CostDef, tier: number): Record<string, number> {
  const t = cost.tiers;
  return t[Math.min(tier, t.length) - 1] ?? {};
}

/**
 * Kosten, um Level `level` auf Stufe `tier` zu kaufen:
 * Basiskosten × levelMult^(L − 1) × tierMult^(T − 1) × Kostenfaktor
 */
export function levelCost(
  def: NodeDef,
  tier: number,
  level: number,
  b: Balance,
  costFactor = 1,
): Record<string, Decimal> {
  if (def.firstFree && tier === 1 && level === 1) return {};
  const base = tierCostBase(def.cost, tier);
  const lm = def.cost.levelMult ?? b.costLevelMult;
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
