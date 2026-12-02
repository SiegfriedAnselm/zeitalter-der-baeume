import type { CostDef } from '../engine/types';

/**
 * Rohstoffe, mit denen in Zeitalter r typischerweise bezahlt wird.
 * Alle Werte passen auf Level 1 in die Grundlager dieses Zeitalters.
 * Jenseits der Zukunft (r > 9) wächst der letzte Satz weiter (unendlich).
 */
export function ageCost(r: number, m = 1): Record<string, number> {
  const k = (v: number) => Math.max(1, Math.round(v * m));
  const sets: Record<number, Record<string, number>> = {
    1: { food: 40, planks: 15 },
    2: { food: 25, bronze: 5 },
    3: { bread: 25, iron: 6 },
    4: { coins: 15, marble: 12 },
    5: { marble: 25, steel: 8 },
    6: { steel: 20, books: 8 },
    7: { books: 20, goods: 6 },
    8: { goods: 15, fuel: 8 },
    9: { fuel: 20, chips: 6 },
  };
  const base = sets[Math.max(1, Math.min(9, r))];
  const extra = r > 9 ? Math.pow(4, r - 9) : 1;
  const out: Record<string, number> = {};
  for (const [res, v] of Object.entries(base)) out[res] = k(v * extra);
  return out;
}

/** Kosten über drei Stufen: Stufe I mit den Rohstoffen von Zeitalter r, Stufe II von r+1 … */
export function tiered(r: number, m = 1, extra: (r: number) => Record<string, number> = () => ({})): CostDef {
  return { tiers: [0, 1, 2].map((i) => ({ ...ageCost(r + i, m), ...extra(r + i) })) };
}

/** Wie tiered, aber eine Stufe früher – für die ersten Gebäude einer neuen Kette (deren Produkt es noch nicht gibt). */
export function bootstrap(r: number, m = 1): CostDef {
  return tiered(r - 1, m);
}
