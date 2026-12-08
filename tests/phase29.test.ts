import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { levelCost } from '../src/engine/formulas';
import { Game } from '../src/engine/game';
import { deserialize, SAVE_VERSION, serialize } from '../src/engine/state';

/** Runde 3, Phase 2.9: Wirtschaft und Lagerung (UMBAU-PLAN 2.8). */
const realmOf = new Map(content.categories.map((c) => [c.id, c.realm]));
const node = (id: string) => content.nodes.find((n) => n.id === id)!;
const items = new Set(content.resources.filter((r) => r.item || r.weapon).map((r) => r.id));

describe('Herstellung in der Wirtschaft', () => {
  it('Werkzeuge und Waffenkammer stehen in der Wirtschaft (Kennungen bleiben), die Gießerei bei den Werkzeugen', () => {
    expect(realmOf.get('tools')).toBe('economy');
    expect(realmOf.get('armory')).toBe('economy');
    expect(node('foundry').category).toBe('tools');
    expect(node('workbench').category).toBe('tools');
  });

  it('im Reich Rohstoffe stellt niemand Gegenstände her (nur Rohstoff → Rohstoff)', () => {
    const bad = content.nodes
      .filter((n) => realmOf.get(n.category) === 'resources')
      .filter((n) => n.effects.some((e) => (e.type === 'produce' && items.has(e.res)) || (e.type === 'convert' && Object.keys(e.output).some((r) => items.has(r)))))
      .map((n) => n.id);
    expect(bad).toEqual([]);
  });

  it('Gießerei behält ihren Preis (Kettenschritt 2 hinter der Schmelze)', () => {
    const g = new Game(content);
    expect(g.chainStep.get('foundry')).toBe(2);
  });
});

describe('Lagerung', () => {
  const stores = content.nodes.filter((n) => (n.stage ?? 1) === 1 && n.effects.some((e) => e.type === 'storage' && e.group !== 'forest'));

  it('jedes Lager steht im Dorf-Ast Lagerung und wird von einem Punkt im Forschungszweig Lagerung freigeschaltet', () => {
    expect(stores.length).toBeGreaterThanOrEqual(15);
    const research = new Map(content.research.map((r) => [r.id, r]));
    const bad: string[] = [];
    for (const n of stores) {
      if (realmOf.get(n.category) !== 'storage') bad.push(`${n.id}: Reich ${realmOf.get(n.category)}`);
      if (n.id === 'b_warehouse') continue; // Lagerhaus: +10 % in allen Lagern, kein Material
      const flags = JSON.stringify(n.unlock).match(/research:([a-z_]+)/g) ?? [];
      const r = flags.map((f) => research.get(f.slice(9))).find((x) => x?.category === 'r_storage');
      if (!r) bad.push(`${n.id}: keine Lager-Forschung`);
    }
    expect(bad).toEqual([]);
  });

  it('ein Punkt je Material: jede Lager-Forschung schaltet genau ein Lager frei', () => {
    const list = content.research.filter((r) => r.category === 'r_storage');
    for (const r of list) expect(stores.filter((n) => JSON.stringify(n.unlock).includes(`research:${r.id}"`)).length).toBe(1);
  });

  it('Ast Lagerung erscheint mit dem ersten Lager-Punkt', () => {
    const g = new Game(content);
    expect(g.isVisible('storage')).toBe(false);
    g.state.research.done.store_stone = 0;
    g.state.flags['research:store_stone'] = '1';
    g.state.stats['made:stone'] = new (g.res('stone').constructor as any)(50);
    g.recompute();
    expect(g.isVisible('storage')).toBe(true);
    expect(g.isVisible('stonestore')).toBe(true);
  });
});

describe('Baukosten passend zu Gebäude und Stufe', () => {
  it('ab Stufe II kostet schon Level 1 mindestens zwei Güter', () => {
    const bad = content.nodes
      .filter((n) => (n.stage ?? 1) >= 2 && !n.cost.tiers.every((t) => Object.keys(t).every((r) => r === 'legacy')))
      .filter((n) => Object.keys(levelCost(n, n.stage!, 1, content.balance)).length < 2)
      .map((n) => n.id);
    expect(bad).toEqual([]);
    // Spieltest 0.8.0, Bild 14/15: Holzlager II und Kaserne II nicht mehr nur Quader bzw. Bretter
    expect(Object.keys(levelCost(node('woodstore_t2'), 2, 1, content.balance)).length).toBe(2);
    expect(Object.keys(levelCost(node('b_barracks_t2'), 2, 1, content.balance)).length).toBe(2);
  });

  it('Kaserne auch aus Stein, spätere Stufen Eisen und Stahl; Schießhaus mit Seilen und Spitzen', () => {
    const goods = (id: string) => new Set((node(id).cost.levels ?? []).flatMap((l) => l.map(([r]) => r)));
    const all = (id: string, T: number) => new Set(node(T > 1 ? `${id}_t${T}` : id).cost.levels![T - 1].map(([r]) => r));
    expect(all('b_barracks', 1).has('stone')).toBe(true);
    expect(all('b_barracks', 2).has('blocks')).toBe(true);
    expect(all('b_barracks', 4).has('iron')).toBe(true);
    expect(all('b_barracks', 5).has('steel')).toBe(true);
    for (const T of [1, 2]) {
      expect(all('b_range', T).has('ropes')).toBe(true);
      expect(all('b_range', T).has('arrowheads')).toBe(true);
    }
    expect(goods('b_range').has('arrows')).toBe(true);
  });
});

describe('Nachfolger auf dem Endstand', () => {
  it('Einheit → nächste Einheit, Stufe → nächste Stufe', () => {
    const g = new Game(content);
    expect(g.successor('u_club')).toBe('u_spear');
    expect(g.successor('u_sling')).toBe('u_archer');
    expect(g.successor('woodstore')).toBe('woodstore_t2');
    expect(g.successor('forest')).toBeUndefined();
  });
});

describe('Migration v18 → v19', () => {
  it('gebaute oder entdeckte Lager behalten ihre Freischaltung, alles bleibt sichtbar', () => {
    const g = new Game(content);
    g.state.nodes.woodstore = { tier: 1, level: 3 };
    g.state.nodes.stonecollector = { tier: 1, level: 1 };
    g.state.discovered.stonestore = 10;
    g.state.discovered.woodstore = 5;
    g.state.time = 900;
    const raw = JSON.parse(serialize(g.state));
    raw.version = 18;
    // ein v18-Stand kennt die Lager-Forschung noch nicht
    delete raw.research.done.store_wood;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(SAVE_VERSION); // Runde 3, Phase 3: danach weiter auf v20
    expect(s.research.done.store_wood).toBe(900);
    expect(s.research.done.store_stone).toBe(900);
    expect(s.research.done.store_reed).toBeUndefined();
    expect(s.flags['research:store_wood']).toBe('1');
    const h = new Game(content, s);
    expect(h.isVisible('storage')).toBe(true);
    expect(h.isVisible('woodstore')).toBe(true);
    expect(h.node('woodstore').level).toBe(3);
    expect(h.isVisible('st_raw')).toBe(true);
    // Runde 3, Phase 4: Der Hinweis der v22-Migration (Forschung) steht jetzt obenauf
    expect(s.log.some((l: { text: string }) => l.text.includes('Lagerung'))).toBe(true);
  });
});
