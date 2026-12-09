import type { Byproduct, Content, Effect, Id, NodeDef, RecipeDef } from './types';

type MakeEffect = Extract<Effect, { type: 'produce' | 'convert' }>;

/** Herstellungs-Effekt (Abbau oder Umwandlung)? */
export function isMakeEffect(e: Effect): e is MakeEffect {
  return e.type === 'produce' || e.type === 'convert';
}

/**
 * Rezepte aus den Herstellungs-Effekten der Knoten bauen. Ein Abbau-Effekt (`produce`) ist ein Rezept ohne Inputs mit
 * einem Stück Hauptertrag je Arbeitsgang, eine Umwandlung (`convert`) ein Rezept mit Inputs. Weitere `produce`-Effekte
 * desselben Knotens gibt es nicht mehr: Nebenprodukte stehen als `byproducts` am Rezept (Runde 3, Phase 1).
 * `ageOf` liefert die Epoche des Knotens, `blockAge` die Standard-Epoche der Nebenprodukt-Blockade.
 */
export function buildRecipes(nodes: NodeDef[], ageOf: (n: NodeDef) => number, blockAge?: number): RecipeDef[] {
  const out: RecipeDef[] = [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const n of nodes) {
    // Epoche der Gebäude-Linie (Stufe I): Holzfäller IV bleibt ein Gebäude der Urzeit
    const lineAge = ageOf(byId.get(n.base ?? n.id) ?? n);
    n.effects.forEach((e, i) => {
      if (!isMakeEffect(e)) return;
      const byproducts: Record<Id, Byproduct> = {};
      // Runde 3, Phase 6: Nebenprodukte blockieren ab Epoche `blockAge` – nur bei Rezepten dieser Epoche und später
      // (Epoche der Gebäude-Linie; ältere Gebäude bleiben bei „verfällt“, wie die Logistik ältere Gebäude bei 100 %
      // lässt), außer das Rezept nennt selbst eine Epoche (`byproductsBlockFrom`).
      const age = ageOf(n);
      const blocked = e.byproductsBlockFrom ?? (blockAge !== undefined && lineAge >= blockAge ? blockAge : undefined);
      for (const [r, amount] of Object.entries(e.byproducts ?? {})) {
        byproducts[r] = blocked === undefined ? { amount } : { amount, blockedFromAge: blocked };
      }
      out.push({
        id: `${n.id}#${i}`,
        node: n.id,
        effect: i,
        input: e.type === 'convert' ? e.input : {},
        ...(e.type === 'convert' && e.tierInputs ? { tierInputs: e.tierInputs } : {}),
        output: e.type === 'convert' ? e.output : { [e.res]: 1 },
        byproducts,
        cycleSec: e.perMin > 0 ? 60 / e.perMin : Infinity,
        age,
        energy: e.energy ?? 0,
        ...(n.job ? { job: n.job } : {}),
      });
    });
  }
  return out;
}

/** Rezepte eines Inhalts: die mitgelieferten oder (z. B. in Tests) aus den Knoten abgeleitet. */
export function contentRecipes(content: Content): RecipeDef[] {
  if (content.recipes) return content.recipes;
  const catRing = new Map(content.categories.map((c) => [c.id, c.ring]));
  return buildRecipes(content.nodes, (n) => n.ring ?? catRing.get(n.category) ?? 1, content.balance.byproductBlockAge);
}

/** Inputs eines Rezepts auf Stufe `tier` (Grundrezept plus `tierInputs` bis zu dieser Stufe). */
export function recipeInput(r: RecipeDef, tier: number): Record<Id, number> {
  if (!r.tierInputs) return r.input;
  const out: Record<Id, number> = { ...r.input };
  for (const [t, extra] of Object.entries(r.tierInputs)) if (Number(t) <= tier) Object.assign(out, extra);
  return out;
}
