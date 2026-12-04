import type { CategoryDef, NodeDef, RecipeDef } from '../engine/types';
import { buildRecipes } from '../engine/recipes';
import { balance } from './balance';

/**
 * Rezepte aller Gebäude (Runde 3, Phase 1; SPIELDESIGN 6.1, PK Anhang C). Geschrieben werden sie als Herstellungs-
 * Effekt am Knoten (`produce` = Abbau ohne Inputs, `convert` = Inputs → Outputs, dazu `byproducts`, `energy`); hier
 * werden sie zu typisierten Rezepten mit Gebäude, Inputs, Outputs, Nebenprodukten, Zykluszeit, Epoche, Energiebedarf
 * und Beruf zusammengebaut. Die Engine führt nur diese Rezepte aus.
 */
export function makeRecipes(nodes: NodeDef[], categories: CategoryDef[]): RecipeDef[] {
  const ring = new Map(categories.map((c) => [c.id, c.ring]));
  return buildRecipes(nodes, (n) => n.ring ?? ring.get(n.category) ?? 1, balance.byproductBlockAge);
}
