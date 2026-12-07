import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { v13to14 } from '../src/data/migrations';
import { convertInput, levelCost, wearOptions } from '../src/engine/formulas';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { fillWorkplaces } from '../src/engine/residents';
import { OldSaveError, SAVE_VERSION, deserialize, parseRaw, runMigrations, serialize } from '../src/engine/state';

/** Runde 3, Phase 2.8: Stände vor v18 werden beim Laden abgelehnt (Neustart); die alten Migrationen prüfen wir direkt. */
const migrateOld = (text: string) => runMigrations(parseRaw(text), content);
import type { NodeDef } from '../src/engine/types';

/**
 * Runde 3, Phase 2 – Urzeit neu (UMBAU-PLAN.md Phase 2, PK Epoche 1, docs/REZEPTE.md „Epoche 1 – Urzeit“).
 */
const byId = new Map(content.nodes.map((n) => [n.id, n]));
const conv = (id: string) => byId.get(id)!.effects.filter((e) => e.type === 'convert') as Array<Extract<NodeDef['effects'][number], { type: 'convert' }>>;
const produce = (id: string) => byId.get(id)!.effects.find((e) => e.type === 'produce') as Extract<NodeDef['effects'][number], { type: 'produce' }>;

describe('Urzeit-Rezepte mit Nebenprodukten', () => {
  it('Holzfäller: 1 Baum → Holz + Rinde; Jäger: Fleisch + Fell + Knochen; Sammler: Beeren + Fasern + selten Feuerstein', () => {
    expect(conv('lumberjack')[0].byproducts).toEqual({ bark: 1 });
    expect(produce('hunter').res).toBe('meat');
    expect(Object.keys(produce('hunter').byproducts ?? {}).sort()).toEqual(['bones', 'fur']);
    expect(produce('gatherer').res).toBe('berries');
    const gb = produce('gatherer').byproducts!;
    expect(gb.fibers).toBeGreaterThan(0);
    // Feuerstein: etwa jeder vierte Gang (2 Beeren je Gang → ⅛ je Beere)
    expect(gb.flint * 2).toBeCloseTo(0.25);
    // Steinsammler: Lesesteine, selten Feuerstein
    expect(produce('stonecollector').res).toBe('stone');
    expect(produce('stonecollector').byproducts?.flint).toBeGreaterThan(0);
    expect(produce('stonecollector').byproducts!.flint).toBeLessThan(gb.flint);
  });

  it('Nebenprodukte kommen im Lager an (Jäger in einer Minute)', () => {
    const g = new Game(content);
    g.state.nodes.hunter = { tier: 1, level: 1 };
    fillWorkplaces(g);
    g.simulate(60);
    const got = (r: string) => g.res(r).toNumber() + g.buffered(r);
    expect(got('meat')).toBeCloseTo(4, 0);
    expect(got('fur')).toBeCloseTo(2, 0);
    expect(got('bones')).toBeCloseTo(2, 0);
  });

  it('Lagerfeuer: Seil aus 3 Fasern oder 2 Schilf + 1 Faser, gebratenes Fleisch, Wissen', () => {
    const recipes = conv('campfire').map((e) => [e.input, e.output]);
    expect(recipes).toContainEqual([{ fibers: 3 }, { ropes: 1 }]);
    expect(recipes).toContainEqual([{ reed: 2, fibers: 1 }, { ropes: 1 }]);
    expect(recipes.some(([i, o]) => i.meat && o.roastmeat)).toBe(true);
    expect(recipes.some(([, o]) => o.knowledge)).toBe(true);
    // Das Lagerfeuer kommt mit dem ersten Feuerstein
    expect(content.categories.find((c) => c.id === 'lore')!.unlock).toEqual({ stat: 'made:flint', gte: 1 });
  });

  it('Automatik am Lagerfeuer schont den Engpass: bei viel Schilf das Schilf-Seil', () => {
    const g = new Game(content);
    g.state.nodes.campfire = { tier: 1, level: 1 };
    g.state.nodes.reedstore = { tier: 1, level: 3 };
    g.recompute();
    g.state.res.reed = D(100);
    g.state.res.fibers = D(10);
    g.state.res.logs = D(50);
    g.state.res.knowledge = D(100); // Wissen reicht – es geht um die Seile
    fillWorkplaces(g);
    g.simulate(1);
    const e = byId.get('campfire')!.effects[g.machines.campfire.recipe!] as any;
    expect(e.input).toEqual({ reed: 2, fibers: 1 });
  });

  it('Werkplatz: Rezepte aus REZEPTE.md; Feuerstein steckt in Werkzeug und Speer (echte Wahl)', () => {
    expect(byId.get('workbench')!.name).toBe('Werkplatz');
    const outs = conv('workbench').map((e) => Object.keys(e.output)[0]);
    expect(outs).toEqual(expect.arrayContaining(['stoneaxe', 'stonehammer', 'diggingstick', 'scraper', 'bonespear', 'arrowheads']));
    const flintUsers = conv('workbench').filter((e) => e.input.flint).map((e) => Object.keys(e.output)[0]);
    expect(flintUsers).toEqual(expect.arrayContaining(['stoneaxe', 'scraper', 'arrowheads']));
    // Der Knochenspeer braucht eine Pfeilspitze – also auch Feuerstein
    expect(conv('workbench').find((e) => e.output.bonespear)!.input.arrowheads).toBeGreaterThan(0);
  });

  // Runde 3, Phase 2.5: Waffen nur für Kampf – der Jäger verschleißt den Jagdspeer statt des Knochenspeers (UMBAU-PLAN 2.8)
  it('Jagdspeer-Kreislauf: Der Jäger verschleißt ab Level 3 Jagdspeere, der Werkplatz macht sie aus seinen Knochen', () => {
    const e = byId.get('hunter')!.effects.find((x) => x.type === 'produce')!;
    expect(wearOptions((e as any).wear).map((o) => o.res)).toEqual(['huntspear']);
    const wb = byId.get('workbench')!.effects.find((x) => x.type === 'convert' && 'huntspear' in x.output) as any;
    expect(wb.input.bones).toBeGreaterThan(0);
    expect((e as any).wear.fromTier).toBe(1);
    expect((e as any).wear.fromLevel).toBe(3);
  });

  it('Forschung der Urzeit: Feuer machen, Vorratsgruben 1, Werkzeugbau, Fallen (Köder: Beeren)', () => {
    const r = new Map(content.research.map((x) => [x.id, x]));
    for (const id of ['firemaking', 'storagepits', 'toolmaking', 'trapping']) expect(r.get(id)?.ring, id).toBe(1);
    const g = new Game(content);
    g.state.research.done.trapping = 1;
    g.state.nodes.hunter = { tier: 1, level: 1 };
    g.state.res.berries = D(0);
    g.recompute();
    expect(g.stats['node%:hunter'] ?? 0).toBe(0);
    g.state.res.berries = D(10);
    g.recompute();
    expect(g.stats['node%:hunter']).toBeCloseTo(0.25);
    // Werkzeugbau öffnet den Werkplatz, Vorratsgruben die Vorratsgrube
    expect(content.categories.find((c) => c.id === 'tools')!.unlock).toEqual({ flag: 'research:toolmaking' });
    expect(byId.get('granary')!.unlock).toEqual({ flag: 'research:storagepits' });
  });

  it('Förster, Seilerei, Spitzenmacher, Sägewerk, Steinmetz, Fischer und Feld sind Jungsteinzeit', () => {
    const cat = new Map(content.categories.map((c) => [c.id, c.ring]));
    for (const id of ['forester', 'ropery', 'tipmaker', 'sawmill', 'mason', 'fisher', 'field']) {
      const n = byId.get(id)!;
      expect(Math.max(n.ring ?? 0, cat.get(n.category) ?? 1), id).toBe(2);
    }
  });

  it('jedes Urzeit-Gut hat mindestens 3 Abnehmer in der Urzeit (auch Nebenprodukte: Rinde, Fell, Knochen, Fasern, Feuerstein)', () => {
    const cat = new Map(content.categories.map((c) => [c.id, c.ring]));
    const age = (n: NodeDef) => Math.max(n.ring ?? 0, cat.get(n.category) ?? 1);
    const urzeit = content.nodes.filter((n) => age(n) === 1);
    const users: Record<string, Set<string>> = {};
    const use = (r: string, id: string) => (users[r] ??= new Set()).add(id);
    for (const n of urzeit) {
      for (let l = 1; l <= Math.min(5, n.maxLevel ?? 5); l++) for (const r of Object.keys(levelCost(n, 1, l, content.balance))) use(r, n.id);
      for (const e of n.effects) {
        if (e.type === 'convert') for (const r of Object.keys(convertInput(e, 1))) use(r, n.id);
        if ((e.type === 'produce' || e.type === 'convert') && e.wear) for (const o of wearOptions(e.wear)) use(o.res, n.id);
      }
    }
    for (const u of content.combat.units.filter((x) => x.ring === 1)) for (const r of [...Object.keys(u.train!.cost), ...Object.keys(u.train!.gear)]) use(r, 'unit:' + u.id);
    const thin = ['bark', 'fur', 'bones', 'fibers', 'flint', 'ropes', 'bonespear', 'arrowheads'].filter((r) => (users[r]?.size ?? 0) < 3);
    expect(thin.map((r) => `${r}: ${[...(users[r] ?? [])].join(', ')}`)).toEqual([]);
  });

  // Runde 3, Phase 2.5: Jagdspeer statt Knochenspeer im Tribut (Waffen nur für Kampf)
  it('Aufstieg 1 → 2 kostet Urzeit-Güter (Holz, Nahrung, Stein, Seil, Fell, Jagdspeer)', () => {
    expect(Object.keys(content.ages[1].cost).sort()).toEqual(['food', 'fur', 'huntspear', 'logs', 'ropes', 'stone']);
  });

  it('Truppen der Urzeit kosten Urzeit-Güter; Kaserne und Schießhaus ebenso; Palisade aus Holz und Seil', () => {
    // Runde 3, Phase 2.9: Kaserne auch aus Stein, Schießhaus auch aus Seilen und Spitzen
    expect(Object.keys(byId.get('b_barracks')!.cost.tiers[0])).toEqual(['logs', 'stone', 'food', 'fur']);
    expect(Object.keys(byId.get('b_range')!.cost.tiers[0])).toEqual(['logs', 'arrowheads', 'bones', 'ropes']);
    expect(Object.keys(byId.get('d_wall')!.cost.tiers[0])).toEqual(['logs', 'ropes']);
  });
});

describe('Nahrung als Mischform (Plan 2.2)', () => {
  it('Vorrat = Summe der Sorten × Nährwert; Leiste zeigt nur „Nahrung“', () => {
    const g = new Game(content);
    g.state.res.meat = D(10); // ×2
    g.state.res.berries = D(5); // ×1
    g.state.res.roastmeat = D(4); // ×3
    expect(g.res('food').toNumber()).toBe(20 + 5 + 12);
    expect(g.isPool('food')).toBe(true);
    // Grenze: Summe der Grenzen der Sorten × Nährwert
    const sorts = content.resources.filter((r) => r.pool === 'food');
    const sum = sorts.reduce((s, r) => s + g.cap(r.id)!.toNumber() * (r.nutrition ?? 1), 0);
    expect(g.cap('food')!.toNumber()).toBe(sum);
  });

  it('Kosten „Nahrung“ ziehen aus den Sorten – Voreinstellung: was am schnellsten verdirbt zuerst', () => {
    const g = new Game(content);
    const urzeit = g.eatOrder('food').filter((r) => ['berries', 'meat', 'roastmeat'].includes(r));
    expect(urzeit).toEqual(['berries', 'meat', 'roastmeat']); // gleich schnell verderblich: kleinerer Nährwert zuerst
    expect(g.eatOrder('food').indexOf('roastmeat')).toBeGreaterThan(g.eatOrder('food').indexOf('meat'));
    g.state.res.berries = D(5);
    g.state.res.meat = D(10);
    g.state.res.roastmeat = D(10);
    g.spend('food', D(9)); // 5 Beeren (5) + 2 Fleisch (4)
    expect(g.res('berries').toNumber()).toBe(0);
    expect(g.res('meat').toNumber()).toBeCloseTo(8);
    expect(g.res('roastmeat').toNumber()).toBe(10);
  });

  it('Reihenfolge beim Essen ist einstellbar und bleibt im Spielstand', () => {
    const g = new Game(content);
    g.setEatOrder('food', ['roastmeat', 'meat']);
    expect(g.eatOrder('food').slice(0, 3)).toEqual(['roastmeat', 'meat', 'berries']);
    g.state.res.berries = D(10);
    g.state.res.roastmeat = D(2);
    g.spend('food', D(9)); // 2 gebratenes Fleisch (6) + 3 Beeren (Fleisch ist leer)
    expect(g.res('roastmeat').toNumber()).toBe(0);
    expect(g.res('berries').toNumber()).toBeCloseTo(7);
    const copy = new Game(content, deserialize(serialize(g.state), content));
    expect(copy.eatOrder('food')[0]).toBe('roastmeat');
    g.setEatOrder('food', undefined);
    expect(g.eatOrder('food')[0]).toBe('berries');
  });

  it('Kaufen mit Nahrung bezahlt aus den Sorten; Ertrag auf „Nahrung“ (Beute) landet bei den Beeren', () => {
    const g = new Game(content);
    g.state.res.meat = D(10);
    g.buy('lumberjack');
    const need = g.buyInfo('lumberjack').cost.food.toNumber(); // Level 2 kostet Nahrung
    g.state.res.stone = D(100);
    expect(g.buy('lumberjack')).toBe(true);
    expect(g.res('meat').toNumber()).toBeCloseTo(10 - need / 2); // aus Fleisch bezahlt (Nährwert 2)
    g.gain('food', D(5));
    expect(g.res('berries').toNumber()).toBe(5);
    // hergestellte Sorten zählen mit Nährwert zu „made:food“ (Freischaltungen, Heureka)
    const h = new Game(content);
    h.state.nodes.hunter = { tier: 1, level: 1 };
    fillWorkplaces(h);
    h.simulate(60);
    expect(h.stat('made:food').toNumber()).toBeCloseTo(h.stat('made:meat').toNumber() * 2, 5);
  });

  it('kein Verderb in dieser Phase; „Nahrung pro Haus“ ist vorbereitet (0 = aus)', () => {
    expect(content.balance.foodPerHouse).toBe(0);
    const g = new Game(content);
    g.state.res.berries = D(20);
    g.simulate(600);
    expect(g.res('berries').toNumber()).toBe(20);
  });
});

describe('Spielstand v13 → v14 (Nahrung in Sorten, Wald-Knoten)', () => {
  function v13(): string {
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 3 };
    g.state.nodes.gatherer = { tier: 1, level: 2, buf: { in: {}, out: { berries: 0 } } } as any;
    const raw = JSON.parse(serialize(g.state));
    raw.version = 13;
    delete raw.nodes.forest;
    delete raw.eatOrder;
    raw.res = { trees: '§30', logs: '§50', food: '§77' };
    raw.nodes.gatherer.buf = { in: {}, out: { food: 3 } };
    return JSON.stringify(raw);
  }

  it('alte Nahrung wird zu Beeren (1 : 1, auch im Puffer), der Wald steht und ist voll', () => {
    expect(() => deserialize(v13(), content)).toThrow(OldSaveError); // Phase 2.8: vor dem Schnitt v18
    const s = migrateOld(v13());
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.res.food).toBeUndefined();
    expect(s.res.berries.toNumber()).toBe(77);
    expect(s.nodes.gatherer.buf?.out).toEqual({ berries: 3 });
    expect(s.nodes.forest).toEqual({ tier: 1, level: 1 });
    expect(s.res.trees.toNumber()).toBe(400);
    expect(s.nodes.forester.level).toBe(3); // gebaute Knoten bleiben
    expect(s.log[0].text).toMatch(/Beeren/);
  });

  it('der migrierte Stand lädt und läuft weiter (Ladetest)', () => {
    const g = new Game(content, migrateOld(v13()));
    expect(g.res('food').toNumber()).toBe(77);
    g.simulate(120);
    expect(g.res('food').toNumber()).toBeGreaterThan(0);
    expect(() => serialize(g.state)).not.toThrow();
    expect(v13to14({ version: 13, res: {}, nodes: {} }).nodes.forest).toBeDefined();
  });
});
