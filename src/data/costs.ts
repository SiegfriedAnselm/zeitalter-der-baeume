import type { CostDef } from '../engine/types';

/**
 * Rohstoffe, mit denen in Epoche r typischerweise bezahlt wird (Runde 3: 10 Epochen).
 * Alle Werte passen auf Level 1 in die Grundlager dieser Epoche. Das erste Gut ist das Gut für Level 1 (Level n = n
 * Ressourcen), das zweite kommt ab Level 2 dazu.
 * Epoche 10 (Magie und Glaube) hat bis Phase 13 keine eigenen Güter: Dort und jenseits wächst der Satz der Zukunft weiter.
 */
export function ageCost(r: number, m = 1): Record<string, number> {
  const k = (v: number) => Math.max(1, Math.round(v * m));
  const sets: Record<number, Record<string, number>> = {
    1: { food: 40, logs: 25 }, // Urzeit: Nahrung und Holz
    2: { food: 40, planks: 15 }, // Jungsteinzeit (früher Steinzeit)
    3: { food: 25, bronze: 5 }, // Bronzezeit
    4: { cloth: 10, iron: 6 }, // Eisenzeit (Antike)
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

/** Kosten über drei Stufen: Stufe I mit den Rohstoffen von Epoche r, Stufe II von r+1 … */
export function tiered(r: number, m = 1, extra: (r: number) => Record<string, number> = () => ({})): CostDef {
  return { tiers: [0, 1, 2].map((i) => ({ ...ageCost(r + i, m), ...extra(r + i) })) };
}

/** Wie tiered, aber eine Stufe früher – für die ersten Gebäude einer neuen Kette (deren Produkt es noch nicht gibt). */
export function bootstrap(r: number, m = 1): CostDef {
  return tiered(r - 1, m);
}
